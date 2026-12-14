import test from "node:test";
import assert from "node:assert/strict";
import {
  deletePost, getErrorMessage, isUsernameAvailable, loadComments, loadFeed, loadFollowState, loadFollowStates,
  loadMutualFollowState, loadProfileConnections, mapProfile, recordReelView,
  getProfileImageCropRect, normalizeSocialCount, prepareProfileImage, publishPost, respondFollowRequest, startConversation,
  setFollow, signMedia,
} from "../src/socialService.js";

function query(result, onSelect = () => {}, onRange = () => {}) {
  return {
    select(fields, options) { onSelect(fields, options); return this; },
    order() { return this; },
    range(start, end) { onRange(start, end); return this; },
    eq() { return this; },
    in() { return this; },
    then(resolve, reject) { return Promise.resolve(result).then(resolve, reject); },
  };
}

test("profile mapping only shows verification for actually verified or approved profiles", () => {
  assert.deepEqual(mapProfile({
    id: "user-1",
    display_name: "Ana",
    username: "ana",
    bio: null,
    city: null,
    avatar_path: null,
    cover_path: null,
    kind: "cliente",
    verified_at: null,
    partner_approved_at: null,
    is_private: true,
    phone: "must not be copied",
  }), {
    id: "user-1",
    name: "Ana",
    username: "ana",
    bio: "",
    city: "",
    avatar: "",
    cover: "",
    kind: "cliente",
    verified: false,
    partnerApproved: false,
    isPrivate: true,
  });

  assert.equal(mapProfile(null), null);
  assert.equal(mapProfile({ verified_at: "2026-10-16T12:00:00Z" }).verified, true);
  assert.equal(mapProfile({ partner_approved_at: "2026-10-16T12:00:00Z" }).verified, true);
});

test("signed profile media is renewed after its cache lifetime", async () => {
  const originalNow = Date.now;
  let now = 1_800_000_000_000;
  let calls = 0;
  Date.now = () => now;
  const client = {
    supabaseUrl: "https://example.supabase.co",
    storage: {
      from: bucket => ({
        createSignedUrl: async (path, expiresIn) => {
          calls += 1;
          assert.equal(bucket, "social-media");
          assert.equal(path, "profile/avatar-test.webp");
          assert.equal(expiresIn, 3600);
          return { data: { signedUrl: `https://example.supabase.co/${calls}` }, error: null };
        },
      }),
    },
  };
  try {
    const firstUrl = await signMedia(client, "profile/avatar-test.webp");
    now += 55 * 60 * 1000 + 1;
    const refreshedUrl = await signMedia(client, "profile/avatar-test.webp");
    assert.equal(firstUrl, "https://example.supabase.co/1");
    assert.equal(refreshedUrl, "https://example.supabase.co/2");
    assert.equal(calls, 2);
  } finally {
    Date.now = originalNow;
  }
});

test("profile, Reel, and commercial schema errors point to the required Supabase migrations", () => {
  assert.match(getErrorMessage({
    code: "PGRST202",
    message: "Could not find the function public.get_fortalfy_profile_social_stats(p_profile_id) in the schema cache",
  }), /FORTALFY_SOCIAL_VIEWS_V1\.sql/);
  assert.match(getErrorMessage({
    code: "42703",
    message: "column post_media_1.reel_validated does not exist",
  }), /FORTALFY_REELS_9_16_SUPABASE\.sql/);
  assert.match(getErrorMessage({
    code: "42703",
    message: "column posts.is_reel does not exist",
  }), /FORTALFY_REELS_9_16_SUPABASE\.sql/);
  assert.match(getErrorMessage({
    code: "42703",
    message: "column posts.commercial_content does not exist",
  }), /FORTALFY_COMMERCIAL_GOVERNANCE_AND_DISCOUNTS_V1\.sql/);
  assert.match(getErrorMessage({
    code: "PGRST204",
    message: "Could not find the 'commercial_content' column of 'posts' in the schema cache",
  }), /recarregue o schema do PostgREST/);
});

test("username availability normalizes valid input and skips malformed usernames", async () => {
  const calls = [];
  const client = {
    rpc: async (name, params) => {
      calls.push({ name, params });
      return { data: true, error: null };
    },
  };
  assert.equal(await isUsernameAvailable(client, " @Ana.Fit_30 "), true);
  assert.deepEqual(calls, [{
    name: "is_fortalfy_username_available",
    params: { p_username: "ana.fit_30", p_profile_id: null },
  }]);
  assert.equal(await isUsernameAvailable(client, "an"), false);
  assert.equal(calls.length, 1);
});

test("follow state uses the privacy-aware aggregate RPC and normalizes counts", async () => {
  const calls = [];
  const client = {
    rpc: async (name, params) => {
      calls.push({ name, params });
      return {
        data: [{ followers_count: "12", following_count: 4, is_following: true, request_status: null }],
        error: null,
      };
    },
  };
  assert.deepEqual(await loadFollowState(client, "viewer-1", "profile-1"), {
    followers: 12,
    following: 4,
    isFollowing: true,
    requestStatus: "",
  });
  assert.deepEqual(calls, [{
    name: "get_fortalfy_profile_social_stats",
    params: { p_profile_id: "profile-1" },
  }]);
});

test("social counts normalize missing, invalid, and negative values to finite nonnegative integers", () => {
  assert.equal(normalizeSocialCount("12"), 12);
  assert.equal(normalizeSocialCount(3.8), 3);
  assert.equal(normalizeSocialCount(undefined), 0);
  assert.equal(normalizeSocialCount("NaN"), 0);
  assert.equal(normalizeSocialCount(Number.POSITIVE_INFINITY), 0);
  assert.equal(normalizeSocialCount(-2), 0);
});

test("follow state uses existing follow tables when the aggregate RPC is not installed", async () => {
  const client = {
    rpc: async () => ({
      data: null,
      error: {
        code: "PGRST202",
        message: "Could not find the function public.get_fortalfy_profile_social_stats(p_profile_id)",
      },
    }),
    from(table) {
      let filters = {};
      let options;
      const builder = {
        select(_fields, selectOptions) {
          options = selectOptions;
          return this;
        },
        eq(column, value) {
          filters = { ...filters, [column]: value };
          return this;
        },
        maybeSingle: async () => ({
          data: table === "profile_follows" ? { follower_id: "viewer-1" } : null,
          error: null,
        }),
        then(resolve, reject) {
          const count = filters.followed_id === "profile-1" ? 12 : 4;
          return Promise.resolve({ count, error: null }).then(resolve, reject);
        },
      };
      assert.ok(["profile_follows", "follow_requests"].includes(table));
      if (options?.head) assert.equal(table, "profile_follows");
      return builder;
    },
  };

  assert.deepEqual(await loadFollowState(client, "viewer-1", "profile-1"), {
    followers: 12,
    following: 4,
    isFollowing: true,
    requestStatus: "",
  });
});

test("follow states load in batches for approved partner listings", async () => {
  const calls = [];
  const client = {
    from(table) {
      return {
        select: fields => ({
          eq: (column, value) => ({
            in: async (targetColumn, ids) => {
              calls.push({ table, fields, column, value, targetColumn, ids });
              return table === "profile_follows"
                ? { data: [{ followed_id: "partner-1" }], error: null }
                : { data: [{ followed_id: "partner-2", status: "pending" }, { followed_id: "partner-3", status: "rejected" }], error: null };
            },
          }),
        }),
      };
    },
  };

  assert.deepEqual(await loadFollowStates(client, "viewer-1", ["partner-1", "partner-2", "partner-3", "partner-1"]), {
    "partner-1": { isFollowing: true, requestStatus: "" },
    "partner-2": { isFollowing: false, requestStatus: "pending" },
    "partner-3": { isFollowing: false, requestStatus: "" },
  });
  assert.equal(calls.length, 2);
  assert.ok(calls.every(call => call.column === "follower_id" && call.value === "viewer-1"));
});

test("following a Reel author persists public follows and private follow requests", async () => {
  const calls = [];
  const client = {
    from(table) {
      return {
        upsert: async (row, options) => {
          calls.push({ table, operation: "upsert", row, options });
          return { error: null };
        },
        delete: () => ({
          eq: (column, value) => ({
            eq: async (nextColumn, nextValue) => {
              calls.push({ table, operation: "delete", column, value, nextColumn, nextValue });
              return { error: null };
            },
          }),
        }),
        select: () => ({
          eq: (column, value) => ({
            eq: (nextColumn, nextValue) => ({
              maybeSingle: async () => {
                calls.push({ table, operation: "lookup", column, value, nextColumn, nextValue });
                return { data: null, error: null };
              },
            }),
          }),
        }),
        insert: async row => {
          calls.push({ table, operation: "insert", row });
          return { error: null };
        },
      };
    },
  };

  assert.equal(await setFollow(client, "viewer-1", "creator-1", true), "following");
  assert.equal(await setFollow(client, "viewer-1", "creator-1", false), "not-following");
  assert.equal(await setFollow(client, "viewer-1", "private-creator-1", true, true), "requested");
  assert.deepEqual(calls, [
    {
      table: "profile_follows",
      operation: "upsert",
      row: { follower_id: "viewer-1", followed_id: "creator-1" },
      options: { onConflict: "follower_id,followed_id", ignoreDuplicates: true },
    },
    {
      table: "profile_follows",
      operation: "delete",
      column: "follower_id",
      value: "viewer-1",
      nextColumn: "followed_id",
      nextValue: "creator-1",
    },
    {
      table: "follow_requests",
      operation: "lookup",
      column: "follower_id",
      value: "viewer-1",
      nextColumn: "followed_id",
      nextValue: "private-creator-1",
    },
    {
      table: "follow_requests",
      operation: "insert",
      row: { follower_id: "viewer-1", followed_id: "private-creator-1", status: "pending" },
    },
  ]);
});

test("profile connection lists use the access-controlled paginated RPC", async () => {
  const client = {
    rpc: async (name, params) => {
      assert.equal(name, "get_fortalfy_profile_connections");
      assert.deepEqual(params, {
        p_profile_id: "profile-1",
        p_direction: "followers",
        p_offset: 0,
        p_limit: 3,
      });
      return {
        data: [
          { connection_id: "person-1", display_name: "Ana", username: "ana", avatar_path: "person-1/avatar.jpg" },
          { connection_id: "person-2", display_name: "Bia", username: "bia", avatar_path: null },
          { connection_id: "person-3", display_name: "Caio", username: "caio", avatar_path: null },
        ],
        error: null,
      };
    },
    storage: {
      from: () => ({ createSignedUrl: async path => ({ data: { signedUrl: `signed:${path}` }, error: null }) }),
    },
  };
  const result = await loadProfileConnections(client, "viewer-1", "profile-1", "followers", { limit: 2 });
  assert.deepEqual(result.profiles.map(profile => profile.id), ["person-1", "person-2"]);
  assert.equal(result.profiles[0].avatar, "signed:person-1/avatar.jpg");
  assert.equal(result.hasMore, true);
});

test("Reel view and follow-request responses use server-validated RPCs", async () => {
  const calls = [];
  let inserted = true;
  const client = {
    rpc: async (name, params) => {
      calls.push({ name, params });
      if (name === "record_fortalfy_reel_view") {
        const data = inserted;
        inserted = false;
        return { data, error: null };
      }
      return { data: "accepted", error: null };
    },
  };
  assert.equal(await recordReelView(client, "viewer-1", "reel-1"), true);
  assert.equal(await recordReelView(client, "viewer-1", "reel-1"), false);
  await respondFollowRequest(client, "follower-1", "profile-owner-1", true);
  assert.deepEqual(calls, [
    { name: "record_fortalfy_reel_view", params: { p_post_id: "reel-1" } },
    { name: "record_fortalfy_reel_view", params: { p_post_id: "reel-1" } },
    { name: "respond_fortalfy_follow_request", params: { p_follower_id: "follower-1", p_accept: true } },
  ]);
});

test("Reel publication delegates validation and atomic metadata writes to the server", async () => {
  const calls = [];
  const file = { name: "vertical.webm", type: "video/webm", size: 1024 };
  const postId = "ad1f2df8-5a5d-4fca-aeb8-9cb03f72c137";
  const client = {
    storage: { from: bucket => ({
      upload: async (path, uploadedFile) => {
        calls.push({ operation: "upload", bucket, path, file: uploadedFile });
        return { error: null };
      },
      remove: async paths => ({ error: null, paths }),
    }) },
    functions: { invoke: async (name, options) => {
      calls.push({ operation: "validate", name, options });
      return { data: { valid: true, postId, storagePath: options.body.storagePath }, error: null };
    } },
  };
  assert.deepEqual(await publishPost(client, "owner-1", {
    body: "Treino vertical",
    files: [file],
    isReel: true,
    postId,
  }), { id: postId });
  assert.deepEqual(calls.map(call => call.operation), ["upload", "validate"]);
  assert.equal(calls[0].path, `owner-1/posts/${postId}/00.webm`);
  assert.equal(calls[1].name, "validate-fortalreel-media");
  assert.deepEqual(calls[1].options.body, {
    storagePath: calls[0].path,
    postId,
    caption: "Treino vertical",
    visibility: "public",
  });
});

test("regular posts do not require the optional Reel schema columns", async () => {
  let insertedPost;
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: "active-user-1" } } }, error: null }) },
    from(table) {
      assert.equal(table, "posts");
      return {
        insert: async post => {
          insertedPost = post;
          return { error: null };
        },
      };
    },
  };
  const result = await publishPost(client, "stale-user-id", { body: "Publicação comum" });
  assert.ok(result.id);
  assert.equal(insertedPost.author_id, "active-user-1");
  assert.equal(insertedPost.body, "Publicação comum");
  assert.equal(Object.hasOwn(insertedPost, "is_reel"), false);
});

test("commercial posts are explicitly classified for server-side authorization", async () => {
  let insertedPost;
  const client = {
    from(table) {
      assert.equal(table, "posts");
      return {
        insert: async post => {
          insertedPost = post;
          return { error: null };
        },
      };
    },
  };
  await publishPost(client, "business-1", { body: "Oferta da empresa", commercialContent: true });
  assert.equal(insertedPost.author_id, "business-1");
  assert.equal(insertedPost.sponsored, true);
  assert.equal(insertedPost.commercial_content, true);
  assert.equal(insertedPost.commercial_profile_id, "business-1");
});

test("deleting a post removes its row before cleaning up attached media", async () => {
  const operations = [];
  const client = {
    from(table) {
      if (table === "post_media") {
        return {
          select: () => ({
            eq: async () => ({ data: [{ storage_path: "owner-1/posts/post-1/00.jpg" }], error: null }),
          }),
        };
      }
      if (table === "posts") {
        return {
          delete: () => ({
            eq: async () => {
              operations.push("delete-post");
              return { error: null };
            },
          }),
        };
      }
      throw new Error(`Unexpected table: ${table}`);
    },
    storage: {
      from: bucket => ({
        remove: async paths => {
          operations.push("remove-media");
          assert.equal(bucket, "social-media");
          assert.deepEqual(paths, ["owner-1/posts/post-1/00.jpg"]);
          return { error: null };
        },
      }),
    },
  };

  await deletePost(client, "post-1");
  assert.deepEqual(operations, ["delete-post", "remove-media"]);
});

test("profile images preserve valid animated GIFs and reject excessive source sizes", async () => {
  const gif = { type: "image/gif", size: 1024, name: "avatar.gif" };
  assert.equal(await prepareProfileImage(gif, "avatar_path"), gif);
  await assert.rejects(
    prepareProfileImage({ type: "image/jpeg", size: 16 * 1024 * 1024 }, "cover_path"),
    /15 MB/,
  );
});

test("profile image crop keeps the selected aspect ratio and clamps drag offsets", () => {
  const avatar = getProfileImageCropRect(1200, 800, "avatar_path");
  assert.deepEqual(avatar, {
    x: 200, y: 0, width: 800, height: 800, maxPanX: 200, maxPanY: 0,
  });
  const cover = getProfileImageCropRect(1600, 900, "cover_path");
  assert.ok(Math.abs(cover.width / cover.height - 820 / 312) < 1e-10);
  assert.equal(cover.x, 0);
  assert.equal(cover.y, cover.maxPanY);
  const zoomed = getProfileImageCropRect(1600, 900, "cover_path", 2, 5, -5);
  assert.ok(Math.abs(zoomed.width / zoomed.height - 820 / 312) < 1e-10);
  assert.equal(zoomed.x, 800);
  assert.equal(zoomed.y, 0);
  assert.throws(() => getProfileImageCropRect(0, 800, "avatar_path"), /Dimensões/);
});

test("feed loads mapped counts, the current user's like state, and pagination", async () => {
  let postsQueries = 0;
  const postSelections = [];
  const post = {
    id: "post-1",
    author_id: "author-1",
    body: "Uma publicação",
    shared_post_id: null,
    published_at: "2026-10-13T20:00:00Z",
    author: { id: "author-1", display_name: "Ana", avatar_path: null },
    post_media: [],
    likes: [{ count: 4 }],
    comments: [{ count: 2 }],
    shares: [{ count: 1 }],
    original: null,
  };
  const client = {
    from(table) {
      if (table === "posts") {
        postsQueries += 1;
        const result = postsQueries === 1
          ? { data: [post], error: null, count: 16 }
          : { data: [{ shared_post_id: "post-1" }], error: null };
        return query(result, fields => postSelections.push(fields));
      }
      if (table === "post_likes") return query({ data: [{ post_id: "post-1" }], error: null });
      if (table === "saved_posts") return query({ data: [], error: null });
      throw new Error(`Unexpected table: ${table}`);
    },
  };

  const result = await loadFeed(client, "viewer-1", { offset: 15, limit: 15 });
  assert.equal(result.posts.length, 1);
  assert.equal(result.posts[0].author.name, "Ana");
  assert.equal(result.posts[0].likeCount, 4);
  assert.equal(result.posts[0].commentCount, 2);
  assert.equal(result.posts[0].shareCount, 1);
  assert.equal(result.posts[0].likedByMe, true);
  assert.equal(result.posts[0].savedByMe, false);
  assert.equal(result.hasMore, false);
  assert.equal(postSelections.some(fields => fields.includes("posts!")), false);
  assert.equal(postSelections.some(fields => fields.includes("updated_at")), false);
  assert.equal(postSelections.some(fields => fields.includes("is_reel")), false);
  assert.equal(postSelections.some(fields => fields.includes("reel_validated")), false);
});

test("Reels load a small page without an exact count and batch signed media URLs", async () => {
  const selections = [];
  const ranges = [];
  const signedBatches = [];
  let postsQueries = 0;
  let finishViewCountRequest;
  const reel = {
    id: "reel-1",
    author_id: "author-1",
    body: "Reel",
    shared_post_id: null,
    published_at: "2026-10-13T20:00:00Z",
    author: { id: "author-1", display_name: "Ana", avatar_path: "author/avatar.webp" },
    post_media: [{ id: "media-1", storage_path: "author/posts/reel.mp4", media_type: "video", sort_order: 0 }],
  };
  const client = {
    from(table) {
      if (table === "posts") {
        postsQueries += 1;
        const result = postsQueries === 1
          ? { data: [reel], error: null, count: null }
          : postsQueries === 2
            ? { data: [], error: null }
            : { data: [{ id: "reel-1", likes: [{ count: 7 }], comments: [{ count: 3 }] }], error: null };
        return query(result, (fields, options) => selections.push({ fields, options }), (start, end) => ranges.push([start, end]));
      }
      if (table === "post_likes" || table === "saved_posts") return query({ data: [], error: null });
      throw new Error(`Unexpected table: ${table}`);
    },
    rpc: async () => new Promise(resolve => { finishViewCountRequest = resolve; }),
    storage: {
      from: bucket => {
        assert.equal(bucket, "social-media");
        return {
          createSignedUrls: async (paths, expiresIn) => {
            signedBatches.push({ paths, expiresIn });
            return { data: paths.map(path => ({ path, signedUrl: `signed:${path}` })), error: null };
          },
        };
      },
    },
  };
  let firstPage;
  const pendingFeed = loadFeed(client, "viewer-1", {
    mediaType: "video",
    onPostsReady: page => { firstPage = page; },
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(firstPage.posts[0].media[0].url, "signed:author/posts/reel.mp4");
  assert.equal(firstPage.posts[0].likeCount, 0);
  finishViewCountRequest({ data: [], error: null });
  const result = await pendingFeed;

  assert.equal(selections[0].options, undefined);
  assert.deepEqual(ranges[0], [0, 5]);
  assert.equal(result.posts.length, 1);
  assert.equal(firstPage.posts.length, 1);
  assert.notEqual(result.posts, firstPage.posts);
  assert.equal(result.posts[0].likeCount, 7);
  assert.equal(result.posts[0].commentCount, 3);
  assert.equal(result.posts[0].author.avatar, "signed:author/avatar.webp");
  assert.equal(result.posts[0].media[0].url, "signed:author/posts/reel.mp4");
  assert.equal(result.hasMore, false);
  assert.deepEqual(signedBatches, [{
    paths: ["author/avatar.webp", "author/posts/reel.mp4"],
    expiresIn: 3600,
  }]);
});

test("feed loads shared posts and share counts without recursive PostgREST relationships", async () => {
  let postsQueries = 0;
  const sharedPost = {
    id: "share-1",
    author_id: "author-1",
    body: "",
    shared_post_id: "original-1",
    published_at: "2026-10-13T21:00:00Z",
    author: { id: "author-1", display_name: "Ana", avatar_path: null },
    post_media: [],
    likes: [{ count: 0 }],
    comments: [{ count: 0 }],
  };
  const original = {
    id: "original-1",
    author_id: "author-2",
    body: "Publicação original",
    published_at: "2026-10-13T20:00:00Z",
    author: { id: "author-2", display_name: "Bruna", avatar_path: null },
    post_media: [],
  };
  const client = {
    from(table) {
      if (table === "posts") {
        postsQueries += 1;
        if (postsQueries === 1) return query({ data: [sharedPost], error: null, count: 1 });
        if (postsQueries === 2) return query({ data: [{ shared_post_id: "original-1" }], error: null });
        return query({ data: [original], error: null });
      }
      if (table === "post_likes" || table === "saved_posts") return query({ data: [], error: null });
      throw new Error(`Unexpected table: ${table}`);
    },
  };

  const result = await loadFeed(client, "viewer-1");
  assert.equal(result.posts[0].original.id, "original-1");
  assert.equal(result.posts[0].original.author.name, "Bruna");
  assert.equal(result.posts[0].shareCount, 0);
  assert.equal(postsQueries, 3);
});

test("comments map individual likes and preserve parent relationships", async () => {
  const client = {
    from(table) {
      if (table === "post_comments") return query({
        data: [{
          id: "comment-1",
          post_id: "post-1",
          author_id: "author-1",
          parent_comment_id: null,
          body: "Comentário",
          created_at: "2026-10-13T20:00:00Z",
          author: { id: "author-1", display_name: "Ana", avatar_path: null },
          likes: [{ count: 3 }],
        }],
        error: null,
        count: 1,
      });
      if (table === "post_comment_likes") return query({ data: [{ comment_id: "comment-1" }], error: null });
      throw new Error(`Unexpected table: ${table}`);
    },
  };
  const result = await loadComments(client, "viewer-1", "post-1");
  assert.equal(result.comments[0].author.name, "Ana");
  assert.equal(result.comments[0].parent_comment_id, null);
  assert.equal(result.comments[0].likeCount, 3);
  assert.equal(result.comments[0].likedByMe, true);
  assert.equal(result.hasMore, false);
});

test("database error messages preserve authorization details", () => {
  assert.equal(getErrorMessage({ code: "42501", message: "blocked" }), "Sua conta não tem permissão para esta ação.");
  assert.equal(getErrorMessage({ code: "PGRST205", message: "table missing" }), "Esta área ainda não está habilitada no banco. A equipe precisa aplicar as migrações do Fortalfy no Supabase.");
  assert.equal(getErrorMessage({ message: "E-mail indisponível" }), "E-mail indisponível");
  assert.equal(getErrorMessage(null, "Erro alternativo"), "Erro alternativo");
});

test("direct-message access requires both follow directions and reports a pending request", async () => {
  const edges = new Set(["user-1:user-2"]);
  const client = {
    from(table) {
      const filters = {};
      return {
        select() { return this; },
        eq(column, value) { filters[column] = value; return this; },
        maybeSingle: async () => table === "profile_follows"
          ? { data: edges.has(`${filters.follower_id}:${filters.followed_id}`) ? filters : null, error: null }
          : { data: { status: "pending" }, error: null },
      };
    },
  };

  const state = await loadMutualFollowState(client, "user-1", "user-2");
  assert.deepEqual(state, {
    followsOther: true,
    otherFollowsUser: false,
    canMessage: false,
    requestPending: true,
  });
  edges.add("user-2:user-1");
  assert.equal((await loadMutualFollowState(client, "user-1", "user-2")).canMessage, true);
});

test("starting a conversation is rejected before creating a conversation without mutual follows", async () => {
  let attemptedInsert = false;
  const client = {
    from(table) {
      if (table === "dm_conversations") {
        attemptedInsert = true;
        throw new Error("Conversation must not be created");
      }
      const filters = {};
      return {
        select() { return this; },
        eq(column, value) { filters[column] = value; return this; },
        maybeSingle: async () => ({ data: null, error: null }),
      };
    },
  };

  await assert.rejects(startConversation(client, "user-1", "user-2"), /Vocês precisam se seguir/);
  assert.equal(attemptedInsert, false);
});
