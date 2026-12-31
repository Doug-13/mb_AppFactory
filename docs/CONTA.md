# Conta única dos apps

Uma conta serve para todos os apps. Usa o Supabase, em um só projeto para a fábrica inteira. No Treino Pro, o login é a entrada do app. Dá para seguir sem conta, depois de um aviso de que o histórico pode ser perdido.

![Telas da conta no Treino Pro](imagens/conta.png)

## O que faz hoje
- Entrar com Google, sem senha. O código por e-mail está pronto, mas desligado.
- Guardar o histórico do Treino Pro na conta e recuperá-lo em outro aparelho.
- Sair e excluir a conta dentro do app.
- Abrir e usar o app sem internet. O que foi feito é enviado quando ela volta.

## Cópia na conta
- **Onde:** tabela `app_records`, uma linha por aluno, treino feito ou medida. Serve a todos os apps pela coluna `app`. O banco só mostra e aceita as linhas da própria pessoa.
- **O que vai:** cadastro, planos, medidas, histórico e as observações do professor. O treino em andamento, o tema e os lembretes ficam no aparelho.
- **Quando:** ao abrir, ao voltar para o app, ao sair dele e 4 segundos depois de uma mudança. Se falhar, tenta de novo a cada minuto com o app aberto.
- **Dois aparelhos sem internet:** os treinos e medidas dos dois são somados. Se os dois mudarem o mesmo cadastro ou plano, vale o que for enviado por último.
- **Quem já usava sem conta:** os dados vão junto no primeiro login. Se a conta já tinha histórico, os dois são somados, e fica o plano de quem treinou por último.
- **Várias pessoas no mesmo aparelho:** cada conta tem seus próprios dados. Ao sair, eles ficam guardados e só reaparecem quando a mesma conta entra.
- **Excluir a conta** apaga tudo no servidor. No aparelho, o histórico continua, sem conta.
- **Código:** `packages/account/sync.js` (regras), `packages/account/remote.ts` (rede), `packages/training/records.js` (divisão em registros) e `apps/treino-pro/src/store.tsx`.

## Configuração
- Projeto **MB AppFactory** no Supabase, plano grátis, região São Paulo. O endereço e a chave pública estão em `packages/account/config.ts`, e o banco em `supabase/migrations`.
- **Google:** projeto `mb-appfactory` no [Google Cloud](https://console.cloud.google.com/auth/clients?project=mb-appfactory), com um cliente OAuth do tipo *Aplicativo da Web* que serve para todos os apps. O segredo fica só no Supabase, em [Providers](https://supabase.com/dashboard/project/iaudtvseedhlgkzsqdto/auth/providers).
- **Endereço de volta:** cada app precisa estar em Redirect URLs, na [URL Configuration](https://supabase.com/dashboard/project/iaudtvseedhlgkzsqdto/auth/url-configuration). Para o Treino Pro: `appfactory-treino-pro://conta`.
- **O Google está em modo de teste:** só entram os e-mails cadastrados em [Audience](https://console.cloud.google.com/auth/audience?project=mb-appfactory), até 100. Para abrir a todos, completar a página Branding e usar *Publish app*.
- **E-mail (desligado):** exige SMTP próprio. Sem ele o Supabase só envia para a equipe do projeto, 2 mensagens por hora. Nos modelos *Magic link or OTP* e *Confirm sign up*, trocar o link por `{{ .Token }}`. Depois, ligar `email` em `config.ts`.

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
- **Papéis de academia, professor e aluno não ficam na conta.** A mesma pessoa pode ser professora em uma academia e aluna em outra, então o papel pertence ao vínculo com a academia (veja [ACADEMIAS.md](ACADEMIAS.md)).

## Falta antes de publicar
- Publicar o app no Google Cloud, com página inicial e política de privacidade.
- Testar em aparelho Android com o projeto real, em especial a volta do Google para o app.
- Página na internet para pedir a exclusão da conta, exigida pela Play Store junto com a exclusão no app.
- Política de privacidade e formulário de segurança de dados citando nome, e-mail e dados de treino e medidas. No modo professor, são dados de outras pessoas e podem ser sensíveis pela LGPD, então é preciso prever o consentimento do aluno.
- Limite de uso por conta no banco. O plano grátis tem 500 MB e não inclui cópia de segurança automática.
- No plano grátis, o projeto pausa após 1 semana sem uso. Antes do lançamento, avaliar o plano pago.
