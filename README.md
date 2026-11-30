# UnilTech

Portfólio da UnilTech, empresa de criação de sites fundada por três amigos que se conheceram na faculdade.

## Estrutura

- `index.html`: conteúdo e estrutura das páginas.
- `style.css`: identidade visual, layouts responsivos e animações.
- `script.js`: navegação, prévias interativas e comportamentos da interface.
- `assets/`: logos, fontes locais e suas licenças.

## Executar localmente

O site usa HTML, CSS e JavaScript. O servidor de orçamentos usa Python 3 e SQLite, sem dependências externas.

Na pasta do projeto, no Bash, execute:

```bash
python3 server.py
```

Abra `http://127.0.0.1:8080` para visitar o site e `http://127.0.0.1:8080/admin` para acessar o painel. O servidor pede a senha no terminal ao iniciar. Também é possível defini-la com `UNILTECH_ADMIN_PASSWORD`. O usuário padrão é `admin` e pode ser alterado com `UNILTECH_ADMIN_USER`.

Os pedidos ficam em `data/quotes.sqlite3`. Use `UNILTECH_DB_PATH` para apontar para um volume persistente na hospedagem. Para disponibilizar o painel à equipe pela internet, execute o servidor atrás de um proxy HTTPS e configure as credenciais pelo ambiente da hospedagem. A versão estática do site precisa do servidor para receber pedidos.

## Publicar o site e o painel

O GitHub pode armazenar o código. O endereço atual do GitHub Pages serve apenas o site estático. Para receber pedidos e acessar `/admin` no mesmo domínio, publique o projeto em uma hospedagem que execute o servidor.

### Em um servidor com Docker Compose

1. Copie o projeto para um servidor com Docker Compose. Aponte o DNS de um domínio que você controla para esse servidor e libere as portas 80 e 443.
2. No terminal do servidor, na pasta do projeto, configure o domínio e uma senha exclusiva para o painel:

   ```bash
   export UNILTECH_DOMAIN=seudominio.com.br
   read -r -s -p "Senha do painel: " UNILTECH_ADMIN_PASSWORD
   printf '\n'
   export UNILTECH_ADMIN_PASSWORD
   docker compose up -d --build
   ```

3. Acesse `https://seudominio.com.br/` e envie um orçamento de teste. Abra `https://seudominio.com.br/admin` e entre como `admin` com a senha configurada. Confira se o teste aparece com o botão de WhatsApp. A rota `/healthz` verifica a disponibilidade do banco.

O Caddy recebe as conexões HTTPS e encaminha as rotas ao Python. O volume `quotes` guarda o SQLite entre atualizações e recriações do contêiner. Faça backup desse volume e mantenha a senha fora do repositório. Se houver pedidos no banco local, importe uma cópia para o volume antes de abrir o formulário ao público.

Em plataformas que fornecem HTTPS e volumes próprios, publique somente a imagem do `Dockerfile`, configure a senha pelo painel de segredos e monte o volume persistente em `/app/data`. A porta interna do aplicativo é `8080`.

## Conteúdo

A vitrine apresenta estudos conceituais identificados como demonstrações. Os projetos de clientes e os canais oficiais de contato podem ser incluídos posteriormente.

As animações respeitam a preferência de movimento reduzido do dispositivo. As fontes são carregadas localmente e suas licenças estão em `assets/fonts/`.
