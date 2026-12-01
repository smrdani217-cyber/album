# Para Sempre Nós ❤️

Álbum virtual privado e compartilhado, feito com HTML, CSS, JavaScript e Supabase.

## O que já está incluído

- Cadastro e login por e-mail e senha
- Álbum online compartilhado entre contas autorizadas
- Envio de várias fotos (até 12 MB por foto)
- Galeria responsiva para computador e celular
- Visualização ampliada das fotos
- Favoritar, editar legenda/data, remover e baixar fotos
- Banco de dados e armazenamento de imagens no Supabase

## 1. Criar o projeto Supabase

1. Acesse https://supabase.com e crie uma conta/projeto.
2. Guarde a senha do banco de dados em local seguro.
3. No painel, abra **Project Settings > API** (ou **API Keys**).
4. Copie o **Project URL** e a chave **anon/public**.
5. Abra `js/supabaseClient.js` e substitua:
   - `COLE_AQUI_SUA_PROJECT_URL`
   - `COLE_AQUI_SUA_ANON_PUBLIC_KEY`
6. Nunca use a chave `service_role` no navegador ou neste projeto.

## 2. Criar tabela e armazenamento

1. No painel Supabase, abra **SQL Editor**.
2. Crie uma nova consulta.
3. Copie todo o conteúdo de `supabase-setup.sql`, cole e clique em **Run**.
4. O script cria a tabela `memories`, o bucket privado `couple-photos` e as políticas de segurança.

## 3. Criar as duas contas

1. Abra o site localmente e clique em **Criar conta**.
2. Cadastre seu e-mail e senha.
3. Sua namorada deve abrir o mesmo site e criar a conta dela.
4. Se a confirmação de e-mail estiver habilitada, cada um deve confirmar o e-mail recebido.
5. Depois, ambos entram com suas contas e verão o mesmo álbum.

**Importante — limitar quem pode entrar:** por padrão, o cadastro fica disponível para quem acessar o endereço enquanto o cadastro estiver habilitado. Depois que você e sua namorada criarem e confirmarem as duas contas, abra **Authentication > Providers > Email** e desative novos cadastros/sign-ups, se essa opção estiver disponível no painel. Isso evita que outras pessoas criem contas pelo site. Não compartilhe suas senhas.

## 4. Rodar no VS Code

Não abra o `index.html` com duplo clique. Use um servidor local:

1. Abra a pasta `para-sempre-nos` no VS Code.
2. Instale a extensão **Live Server**.
3. Clique com o botão direito em `index.html` e escolha **Open with Live Server**.
4. O site abrirá em um endereço local, geralmente `http://127.0.0.1:5500`.

## 5. Publicar na internet

Você pode publicar os arquivos estáticos no GitHub Pages, Netlify ou Vercel. O Supabase continua sendo o banco e o armazenamento. Publique a pasta do projeto (não publique senhas nem chaves secretas). A URL e a chave anon/public são usadas no navegador; a segurança depende das políticas RLS e Storage incluídas no SQL.

## Privacidade e cuidados

- O bucket de fotos é privado; o site usa a sessão autenticada para visualizar e baixar.
- As políticas SQL permitem que usuários autenticados do projeto compartilhem o mesmo álbum. Por isso, desative novos cadastros depois de criar as duas contas.
- A chave `anon/public` pode ficar no frontend; **nunca** coloque `service_role` ou senha do banco no JavaScript.
- Faça cópias de segurança das fotos importantes. Um serviço gratuito pode ter limites de armazenamento e tráfego.
- Para remover o projeto, não basta apagar os arquivos locais: as fotos e os dados ficam no Supabase até serem excluídos lá.

## Estrutura

```text
para-sempre-nos/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   └── supabaseClient.js
├── supabase-setup.sql
└── README.md
```
