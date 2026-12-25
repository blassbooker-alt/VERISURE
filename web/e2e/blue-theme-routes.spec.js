import { expect, test } from "@playwright/test";

const routes = [
  "/", "/home", "/activity", "/community", "/communities", "/agenda", "/ia", "/connect",
  "/benefits", "/challenges", "/more", "/campaigns", "/benefits-terms", "/feed", "/pass",
  "/reels", "/people", "/messages", "/creator", "/food", "/partner/gym", "/profile",
  "/workout", "/nutrition", "/progress", "/earnings", "/academy", "/live", "/settings",
  "/shop", "/cart", "/studio",
];

test("unknown routes redirect to home instead of showing a broken page", async ({ page }) => {
  await page.goto("/#/endereco-invalido");
  await expect(page).toHaveURL(/#\/home$/);
  await expect(page.locator("body")).not.toContainText("Página não encontrada");
});

test("32 primary routes keep the blue identity, readable text, and clear images on desktop and mobile", async ({ page }) => {
  test.setTimeout(180_000);
  const failures = [];
  await page.goto("/#/");
  await page.waitForFunction(() => document.querySelector("#root")?.children.length > 0);

  for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);

    for (const route of routes) {
      await page.evaluate(nextRoute => {
        if (window.location.hash !== nextRoute) window.location.hash = nextRoute;
      }, `#${route}`);
      await page.waitForTimeout(250);

      const report = await page.evaluate(() => {
        const parseColor = value => {
          const match = value.match(/rgba?\(([^)]+)\)/i);
          const srgbMatch = value.match(/color\(srgb\s+([^)]+)\)/i);
          if (!match && !srgbMatch) return null;
          const values = (match ? match[1] : srgbMatch[1]).split(/[,\s/]+/).filter(Boolean);
          if (values.length < 3) return null;
          const channel = (item, srgb) => item.endsWith("%")
            ? Number.parseFloat(item) * 2.55
            : Number.parseFloat(item) * (srgb ? 255 : 1);
          const srgb = Boolean(srgbMatch);
          const alphaValue = values[3];
          return {
            r: channel(values[0], srgb),
            g: channel(values[1], srgb),
            b: channel(values[2], srgb),
            a: alphaValue ? (alphaValue.endsWith("%") ? Number.parseFloat(alphaValue) / 100 : Number.parseFloat(alphaValue)) : 1,
          };
        };
        const toLuminance = ({ r, g, b }) => {
          const channel = value => {
            const normalized = value / 255;
            return normalized <= .04045 ? normalized / 12.92 : ((normalized + .055) / 1.055) ** 2.4;
          };
          return .2126 * channel(r) + .7152 * channel(g) + .0722 * channel(b);
        };
        const contrast = (first, second) => {
          const values = [toLuminance(first), toLuminance(second)].sort((a, b) => b - a);
          return (values[0] + .05) / (values[1] + .05);
        };
        const blend = (foreground, background) => ({
          r: foreground.r * foreground.a + background.r * (1 - foreground.a),
          g: foreground.g * foreground.a + background.g * (1 - foreground.a),
          b: foreground.b * foreground.a + background.b * (1 - foreground.a),
          a: foreground.a + background.a * (1 - foreground.a),
        });
        const isGreen = color => {
          if (!color || color.a < .12) return false;
          const maximum = Math.max(color.r, color.g, color.b);
          const minimum = Math.min(color.r, color.g, color.b);
          if (!maximum || (maximum - minimum) / maximum < .13) return false;
          const hue = (() => {
            const r = color.r / 255;
            const g = color.g / 255;
            const b = color.b / 255;
            const delta = Math.max(r, g, b) - Math.min(r, g, b);
            let value = 0;
            if (delta && maximum === color.r) value = 60 * (((g - b) / delta) % 6);
            else if (delta && maximum === color.g) value = 60 * ((b - r) / delta + 2);
            else if (delta && maximum === color.b) value = 60 * ((r - g) / delta + 4);
            return (value + 360) % 360;
          })();
          return hue >= 75 && hue <= 175;
        };
        const elements = [...document.querySelectorAll("#root *")];
        const green = [];
        const lowContrast = [];
        const hiddenImages = [];

        for (const element of elements) {
          const bounds = element.getBoundingClientRect();
          if (!bounds.width || !bounds.height || bounds.bottom < 0 || bounds.top > innerHeight) continue;
          const style = getComputedStyle(element);
          const colors = [
            style.color, style.backgroundColor, style.borderTopColor, style.borderRightColor,
            style.borderBottomColor, style.borderLeftColor, style.outlineColor, style.fill, style.stroke,
          ].map(parseColor);
          for (const image of [style.backgroundImage, style.boxShadow, style.textShadow]) {
            for (const match of image.matchAll(/rgba?\([^)]+\)/gi)) colors.push(parseColor(match[0]));
          }
          if (colors.some(isGreen)) green.push(element.className?.baseVal || element.className || element.tagName);

          if (element.tagName === "IMG" || element.tagName === "VIDEO") {
            if (Number.parseFloat(style.opacity) < .99 || style.filter !== "none") {
              hiddenImages.push(element.className?.baseVal || element.className || element.tagName);
            }
          }

          if (!element.childNodes || ![...element.childNodes].some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())) continue;
          if (element.closest("[aria-hidden='true'], .sr-only") || ["SCRIPT", "STYLE", "SVG"].includes(element.tagName)) continue;
          const foreground = parseColor(style.color);
          if (!foreground || foreground.a < .95) continue;

          const ancestors = [];
          for (let parent = element; parent && parent.id !== "root"; parent = parent.parentElement) {
            ancestors.push(parent);
          }
          let backgroundCandidates = [{
            color: { r: 243, g: 247, b: 252, a: 1 },
            node: "default canvas",
          }];
          for (const parent of ancestors.reverse()) {
            const parentStyle = getComputedStyle(parent);
            const parentClass = typeof parent.className === "string" ? parent.className : "";
            const node = `${parent.tagName}.${parentClass}`;
            const parentColor = parseColor(parentStyle.backgroundColor);
            if (parentColor?.a) {
              backgroundCandidates = backgroundCandidates.map(candidate => ({
                color: blend(parentColor, candidate.color),
                node,
              }));
            }
            const gradientColors = [...parentStyle.backgroundImage.matchAll(/rgba?\([^)]+\)|color\(srgb\s+[^)]+\)/gi)]
              .map(match => parseColor(match[0]))
              .filter(color => color?.a);
            if (gradientColors.length) {
              backgroundCandidates = backgroundCandidates.flatMap(candidate => gradientColors.map(color => ({
                color: blend(color, candidate.color),
                node,
              }))).slice(0, 32);
            }
          }
          const fontSize = Number.parseFloat(style.fontSize);
          const isLarge = fontSize >= 24 || (fontSize >= 18.66 && Number.parseInt(style.fontWeight, 10) >= 700);
          const worstCandidate = backgroundCandidates
            .map(candidate => ({
              ...candidate,
              ratio: contrast(blend(foreground, candidate.color), candidate.color),
            }))
            .reduce((worst, candidate) => candidate.ratio < worst.ratio ? candidate : worst);
          const { color: background, node: backgroundNode, ratio } = worstCandidate;
          if (ratio < (isLarge ? 3 : 4.5)) {
            lowContrast.push({
              text: element.textContent.trim().replace(/\s+/g, " ").slice(0, 70),
              ratio: Number(ratio.toFixed(2)),
              color: style.color,
              backgroundNode,
              background: `rgb(${Math.round(background.r)}, ${Math.round(background.g)}, ${Math.round(background.b)})`,
              selector: `${element.tagName}.${typeof element.className === "string" ? element.className : ""}`.slice(0, 100),
            });
          }
        }

        return {
          theme: document.documentElement.dataset.theme,
          horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
          green: [...new Set(green)].slice(0, 8),
          lowContrast: lowContrast.slice(0, 8),
          hiddenImages: [...new Set(hiddenImages)].slice(0, 8),
        };
      });

      if (report.theme !== "blue" || report.horizontalOverflow || report.green.length || report.lowContrast.length || report.hiddenImages.length) {
        failures.push({ route, viewport: viewport.width, ...report });
      }
    }
  }

  expect(failures, JSON.stringify(failures, null, 2)).toEqual([]);
});
