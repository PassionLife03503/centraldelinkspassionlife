# Smart Link

O painel fica em `/gestao-c9e7a4b2/` e não é divulgado na página pública. Em desenvolvimento, a senha padrão é `admin` e os dados são gravados em `data/smart-links.json`.

Para produção na Vercel, configure no projeto:

- `SMART_LINK_ADMIN_PASSWORD`: senha administrativa do painel.
- `SMART_LINK_ADMIN_SESSION_SECRET`: segredo longo para assinar a sessão (opcional; usa a senha se omitido).
- `KV_REST_API_URL` e `KV_REST_API_TOKEN`: credenciais do Vercel KV/Upstash usadas para persistir os Smart Links entre execuções serverless.

O primeiro registro de teste está em `data/smart-links.json`, com o slug `/go/app`. Quando o KV estiver configurado, crie ou edite os registros pelo painel; a listagem usa o banco remoto.
