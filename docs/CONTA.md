# Conta única dos apps

Uma conta serve para todos os apps. É opcional: cada app continua funcionando sem login e sem internet. Usa o Supabase, em um só projeto para a fábrica inteira.

![Telas da conta no Treino Pro](imagens/conta.png)

## O que faz hoje
- Entrar com Google ou com um código enviado por e-mail, sem senha.
- Sair e excluir a conta dentro do app.
- Manter a pessoa conectada quando não há internet.

**Ainda não faz cópia nem sincronização de dados.** Treinos e orçamentos continuam só no aparelho. A mesma conta vale em todos os apps, mas a pessoa entra uma vez em cada um.

Enquanto `google` e `email` estiverem desligados em `packages/account/config.ts`, o login fica escondido.

## Ativar (uma vez só)
Já feito: projeto **MB AppFactory** no Supabase, plano grátis, região São Paulo, com a função de excluir a própria conta (`supabase/migrations`), e o endereço e a chave pública em `packages/account/config.ts`.

Falta:
1. **Endereço de volta:** em [URL Configuration](https://supabase.com/dashboard/project/iaudtvseedhlgkzsqdto/auth/url-configuration), incluir em Redirect URLs: `appfactory-treino-pro://conta`.
2. **Google:** no [Google Cloud](https://console.cloud.google.com/auth/clients), criar a tela de consentimento e um cliente OAuth do tipo *Aplicativo da Web*, com o URI de redirecionamento `https://iaudtvseedhlgkzsqdto.supabase.co/auth/v1/callback`. Colar o ID e o segredo no provedor Google, em [Providers](https://supabase.com/dashboard/project/iaudtvseedhlgkzsqdto/auth/providers), nunca no repositório. O mesmo cliente serve para todos os apps. Depois, ligar `google` em `config.ts`.
3. **E-mail (opcional):** configurar um SMTP próprio. Sem ele o Supabase só envia para a equipe do projeto, 2 mensagens por hora. Nos modelos *Magic link or OTP* e *Confirm sign up*, trocar o link por `{{ .Token }}`. Depois, ligar `email` em `config.ts`.

Dá para começar só com o Google e deixar o e-mail para depois.

## Usar em outro app
1. No `package.json` do app: `@appfactory/account`, `@appfactory/ui`, `expo-secure-store`, `expo-crypto` e `expo-web-browser`, nas versões do Treino Pro.
2. No `app.json`: `"scheme": "appfactory-<slug>"` e os plugins `expo-secure-store` e `expo-web-browser`.
3. Incluir `appfactory-<slug>://conta` nas Redirect URLs do Supabase.
4. No código:

```tsx
<AccountProvider scheme="appfactory-orcamento-pro">
  <App/>
</AccountProvider>

// Na tela de ajustes, dentro de um Card
<AccountPanel intro="Entre com a mesma conta em todos os nossos apps." dataNote="Seus orçamentos ficam só neste aparelho."/>
```

`AccountPanel` usa os componentes de `packages/ui`. Um app com visual próprio passa os seus em `kit`, como o Treino Pro. `useAccount()` dá acesso ao usuário e ao cliente do Supabase.

## Decisões
- **Aviso esperado no Supabase:** o verificador de segurança aponta que quem está conectado pode executar `delete_my_account`. É intencional: a função não recebe parâmetros e só apaga a conta de quem chama.
- **Google pelo navegador**, e não pela biblioteca nativa: um único cliente OAuth atende todos os apps, sem cadastrar a assinatura de cada um.
- **Sessão no cofre do aparelho** (expo-secure-store), dividida em partes por causa do limite de 2048 bytes por item.
- **Papéis de academia, professor e aluno não ficam na conta.** A mesma pessoa pode ser professora em uma academia e aluna em outra, então o papel pertencerá ao vínculo com a academia, em tabela própria com RLS.

## Falta antes de publicar
- Testar em aparelho Android com o projeto real, em especial a volta do Google para o app.
- Página na internet para pedir a exclusão da conta, exigida pela Play Store junto com a exclusão no app.
- Política de privacidade e formulário de segurança de dados citando nome e e-mail.
- No plano grátis, o projeto pausa após 1 semana sem uso. Antes do lançamento, avaliar o plano pago.
