# Arquitetura e decisões

## Estrutura
- apps/* são executáveis independentes. Cada app depende apenas dos pacotes que utiliza.
- packages/core expõe regras de negócio puras em JS com declarações TypeScript e testes Node.
- packages/ui oferece componentes React Native tipados, tema baseado em preferência do sistema e SafeArea.
- packages/database oferece readJson/writeJson usando expo-sqlite/kv-store. Os dados de cada app permanecem no sandbox do próprio aplicativo. O MVP salva um único documento JSON para evitar atualização parcial entre orçamento e número sequencial.
- packages/documents gera PDF nativo via expo-print e abre a folha nativa de compartilhamento via expo-sharing.
- packages/account oferece a conta única e opcional dos apps. Veja CONTA.md.
- scripts/catalog.json define os produtos. scripts/scaffold.cjs cria arquivos faltantes sem sobrescrever os existentes.
- packages/appearance guarda a escolha de tema (do aparelho, claro ou escuro). Envolva o app em AppearanceProvider e leia useAppearance().scheme; exige expo-sqlite e expo-system-ui.
- packages/reminders agenda lembretes no aparelho por grupo, com sync(grupo, lista). Exige expo-notifications e o plugin no app.json.
- packages/advertising mostra anúncios do AdMob, nativos e banner, com consentimento. Veja ANUNCIOS.md.
- package-lock.json é gerado e mantido na raiz.

## Decisões de v0.1
- Entrada simples com registerRootComponent, navegação local por abas e estado React; Expo Router e Zustand serão avaliados quando a complexidade das rotas/estado justificar. Não foram adicionadas dependências sem uso.
- Idioma pt-BR; internacionalização ficará para uma fase dedicada.
- IDs provisórios com.douglasmello.appfactory.*; escolher e confirmar antes de registrar na Play Store. Não alterar após publicação sem intenção explícita.
- MVP usa dados locais sem backend. Não há sync entre aparelhos.
- Valores monetários em centavos inteiros, quantidades com até 3 decimais, arredondamento por linha e desconto percentual. Validação de limites e escape HTML antes de criar PDF.
- A prévia de PDF não grava orçamento nem avança numeração; salve primeiro para reservar o número.
- IDs de orçamento são locais; a numeração não é documento fiscal.
- Arquivos PDF gerados ficam em cache e são compartilhados pelo sistema. Não há envio automático.
- Não há dados de exemplo ou publicidade real. Configurar monetização mais tarde, por aplicativo.
- Nenhum áudio foi criado nesta fase.

## Evolução
Criar pacotes quando houver necessidade real, não apenas pastas vazias: billing, localization, audio, calculations, backup, analytics, notifications, image-processing. Manter interfaces estáveis, regras de negócio testáveis, migrações explícitas e tratamento de erros.

Para adicionar novo app, incluir uma entrada slug/name/color/description/status no catalog.json, executar node scripts/scaffold.cjs, instalar dependências e implementar App.tsx. Na versão inicial, atualizar também ValidateSet do script Iniciar-App.ps1 e incluir novas dependências quando necessário. Nunca publicar esqueletos.

## Aceitação manual do MVP
1. Iniciar Orçamento Pro e criar orçamento.
2. Tentar salvar sem cliente ou preço: deve exibir erro.
3. Preencher dois itens (2 x R$10,25 e 1,5 x R$20,00), 10% de desconto: total R$45,45.
4. Salvar, fechar/reabrir, conferir valores.
5. Editar status, salvar e conferir total aprovado.
6. Preencher dados da empresa e salvar.
7. Compartilhar PDF, abrir no visualizador e conferir nome, itens, desconto, total e observações.
8. Excluir com confirmação; novo documento deve usar próximo número.
9. Alternar modo escuro e testar teclado, rolagem e acessibilidade.
10. Testar sem internet; os fluxos locais devem funcionar. Compartilhamento depende dos apps instalados.
