# E-mails transacionais Fortalfy

## Estado da implementação

O fluxo de confirmação e de recuperação de senha usa códigos OTP emitidos e validados pelo Supabase Auth; o app não cria nem valida códigos localmente. A redefinição exige validar o código de recuperação, confirmar a nova senha e atualizar a senha via Supabase Auth.

Implementado no código local:

- Cadastro encaminha para confirmação quando o Supabase não cria uma sessão imediatamente.
- Campo de OTP aceita colagem do código completo sem pressupor uma quantidade fixa de caracteres.
- Reenvio usa `auth.resend` com tipo `signup` e espera de 60 segundos na interface.
- Recuperação chama `resetPasswordForEmail`, apresenta um campo para código OTP e só libera a troca de senha após o Supabase criar uma sessão de recuperação válida.
- O template de confirmação escolhe a arte e a mensagem conforme `user_metadata.kind`: influenciadores, contas comerciais (`marca`, `restaurante`, `empresa`, `vendedor`) ou primeiro acesso geral.
- O template de recuperação tem arte e texto próprios. As cinco artes do pack foram reduzidas para JPEGs responsivos em `web/public/assets/email/`.
- `creator-program-welcome.html` está preparado para uma futura mensagem de inscrição no FortalCreator; o app ainda não tem um evento de envio de e-mail associado à inscrição no programa.
- Códigos inválidos/expirados mostram uma mensagem explicativa e permitem solicitar novo envio após o intervalo de segurança.
- Templates responsivos de confirmação e recuperação foram preparados em `supabase/templates/`.
- Assuntos em português foram definidos em `supabase/config.toml`.

## Configuração de produção verificada

No projeto Supabase FORTALFY (`pfmioxdeirbsvqrvoekw`), foi salvo:

- **Site URL:** `https://fortalfy.com.br/`
- **Redirect URL adicional:** `https://fortalfy.com.br/`
- A URL existente do GitHub Pages foi preservada na lista de redirecionamentos.
- **Custom SMTP:** habilitado e apontando para `smtp.resend.com`, porta `465`, usuário `resend`.
- O remetente SMTP já existente permanece `suporte@fortalfy.com.br` com nome `fortalfy`. A senha SMTP não foi lida nem alterada.

## Pendências que precisam ser concluídas antes de ativar os novos templates

1. **DNS atualizado em 18/10/2026:** no Registro.br foram adicionados os registros exatos da equipe Resend `fortalfy`, sem remover nem alterar os apontamentos A/AAAA/CNAME do GitHub Pages:
   - `resend._domainkey` TXT — chave DKIM gerada pelo Resend.
   - `rsend` CNAME → `rsend-sae1.forge.rmta.net`.
   - `send` CNAME → `send.forge.rmta.net`.
   - `_dmarc` TXT → `v=DMARC1; p=none;`.
   Consultas públicas via Google Public DNS confirmam os quatro valores. Em 18/10/2026, o Resend marcou o domínio `fortalfy.com.br` como **verified** e informou que está pronto para enviar e-mails.
2. O SMTP customizado do Supabase está habilitado com host `smtp.resend.com`, porta `465` e usuário `resend`. O remetente mantido é `suporte@fortalfy.com.br` com nome `fortalfy`; essa configuração foi confirmada após atualizar o painel. A credencial SMTP permanece oculta e não foi alterada. Nunca colocá-la no frontend ou no repositório.
3. Publicar o build do app que inclui `web/public/assets/email/` para que as imagens estejam disponíveis nas URLs HTTPS dos templates.
4. No Supabase hospedado, abrir **Authentication → Emails → Templates** e instalar `supabase/templates/confirmation.html` em **Confirm signup** e `supabase/templates/recovery.html` em **Reset password**. Os templates usam `{{ .Token }}`; alterações locais não atualizam a configuração remota automaticamente. `creator-program-welcome.html` não é um template Auth configurado nem é enviado pelo app.
5. A confirmação de e-mail ocorre no cadastro com e-mail; ela não é uma mensagem enviada após cada primeiro login nem após login via Google.
6. Criar uma conta de teste controlada e conferir os logs do Supabase Auth e a entrega no Resend. Confirmar signup, mensagem por tipo de conta, código incorreto/expirado/reutilizado, reenvio, recuperação, troca de senha e login com a senha nova. A entrega real dos templates atualizados ainda depende dessa validação ponta a ponta.

## Testes executados

- `npm.cmd test`: testes unitários, incluindo a associação das imagens aos templates.
- `npm.cmd run build`: build de produção.
- Cobertura de `verifyOtp` para signup e recuperação, incluindo normalização e validação de campos antes da chamada ao Supabase.

Os testes automatizados e o build não comprovam entrega de mensagens nem que os templates foram instalados no Supabase hospedado. O domínio e o remetente SMTP estão documentados como configurados; a entrega das novas artes e do conteúdo atualizado permanece pendente de teste com uma conta controlada.

## Referências oficiais

- [SMTP personalizado no Supabase](https://supabase.com/docs/guides/auth/auth-smtp)
- [Templates de e-mail do Supabase Auth](https://supabase.com/docs/guides/auth/auth-email-templates)
- [URLs de redirecionamento do Supabase Auth](https://supabase.com/docs/guides/auth/redirect-urls)
- [Domínios no Resend](https://resend.com/domains)
