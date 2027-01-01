# Changelog

## Não lançado
- Postar treino: textos que se arrastam e mudam de tamanho, frases prontas e texto próprio, opção de remover os dados do treino e escurecido ajustável. Corrigido o corte reto do escurecido no Android.
- Treino esquecido aberto por mais de 4 horas mostra a duração estimada pelas séries, e não as horas em aberto.
- Treino Pro passa a se chamar **TrainingUp**, com o identificador `com.douglasmello.trainingup`. Os códigos entre professor e aluno começam com TRAININGUP1, e os antigos ainda são aceitos.
- Novo pacote packages/account: conta única e opcional para todos os apps, com Google ou código por e-mail, pelo Supabase. No Treino Pro, o login é a entrada, com aviso para quem seguir sem conta (docs/CONTA.md).
- Treino Pro: histórico salvo na conta e recuperado em outros aparelhos.
- Novo app Treino Pro: alunos, medidas, treinos A a G em sequência, treino em andamento com descanso, histórico, gráficos e troca de dados entre professor e aluno por código.
- Desenhos originais dos exercícios do Treino Pro, parados nas listas e em movimento no treino.
- Treino Pro: lembretes de treino, medidas e fim do descanso, e tema do aparelho, claro ou escuro.
- Treino Pro: novo logo e apresentação inicial para aluno e professor.
- Treino Pro: esteira e demais exercícios de cardio medidos em minutos.
- Treino Pro: área de dicas de treino, alimentação e descanso e números sobre saúde, com fonte em cada item, e dica do dia.
- Treino Pro: atividades fora da academia (corrida, futebol, vôlei e outras), distância nos aparelhos de cardio, calorias estimadas e relatório do ano.
- Treino Pro: passos do celular pelo Health Connect, em Hoje e no relatório do ano. O Android mínimo passa a ser o 8.
- Política de privacidade no login, em Ajustes e no Health Connect, autorização antes de guardar medidas e páginas da política e da exclusão de conta em site/ (docs/PRIVACIDADE.md).
- Treino Pro: imagem para postar treinos, atividades e o ano, com ou sem foto, em formato de story ou feed.
- Novo pacote packages/advertising: anúncios do AdMob, com consentimento e blocos reais só no build da loja. Treino Pro: nativos em Hoje, Dicas, Evolução e treino concluído, e banner em Treinos e no relatório do ano (docs/ANUNCIOS.md).
- Novos pacotes packages/reminders, packages/appearance, packages/steps e packages/post, para usar em qualquer app.
- Novo pacote packages/training com as regras do Treino Pro e testes.
- packages/database: função removeKey.

## 0.1.0 — 2026-12-31
- Monorepo Expo SDK 54 com dez projetos e quatro bibliotecas compartilhadas.
- MVP Orçamento Pro: edição e histórico, validação de itens, desconto, status, SQLite, empresa, PDF e compartilhamento.
- Scripts PowerShell para instalação, execução, validação e preparação de builds EAS.
- Testes de regras de negócio, escape HTML e configuração.
- Os demais projetos são estruturas iniciais; publicidade, Premium, recibos e internacionalização não implementados.
