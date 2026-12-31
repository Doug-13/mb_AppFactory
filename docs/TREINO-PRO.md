# Treino Pro

![Telas do Treino Pro com dados de exemplo](imagens/treino-pro.png)

Substitui a ficha de papel da academia. Funciona sem conta, sem servidor e sem internet.

## Dois modos no mesmo app
- **Vou treinar**: o aluno monta os próprios treinos, usa o modelo A e B ou recebe o treino do professor.
- **Sou professor ou academia**: lista de alunos no tablet ou celular da academia, com cadastro, medidas, treinos e evolução de cada um.

O modo pode ser trocado em Ajustes sem perder dados.

## Regras
- O próximo treino é o seguinte ao último concluído (A, B, A...). Fazer outro treino é permitido, e a sequência continua a partir dele. Treinos sem exercícios são pulados.
- As letras vêm da posição na lista, até o G. O histórico guarda a letra do dia.
- Cada série começa com a carga usada na última vez. Mudar a carga de uma série atualiza as seguintes que tinham o mesmo valor.
- Só as séries marcadas entram no histórico. O treino em andamento é gravado a cada toque e continua se o app for fechado.
- O histórico de cargas é ligado ao nome do exercício, por isso sobrevive à troca do treino.

## Professor e aluno em aparelhos diferentes
O professor envia uma mensagem com um código (`TREINOPRO1...`) pelo WhatsApp ou outro app. O aluno cola a mensagem e recebe treinos e medidas. O aluno pode devolver a evolução do mesmo jeito (medidas e os 12 treinos mais recentes). O código é conferido na chegada, mas **não é criptografado**: quem tiver a mensagem consegue ler os dados. As observações do professor não vão no código.

## Desenhos dos exercícios
Os exercícios da lista têm desenho próprio, com o músculo principal em vermelho. São vetores originais, gerados pelo código em `packages/training/figures.js`, sem imagens de terceiros. Cada exercício guarda só a posição inicial e a final, e por isso o mesmo desenho aparece parado nas listas e em movimento durante o treino. Exercício criado pela pessoa mostra o corpo com o grupo muscular em destaque. Um professor deve revisar as posturas antes da publicação.

## Dados
Um registro de índice (`treino-pro:v1`), um por aluno (`treino-pro:v1:student:<id>`) e um para o treino em andamento (`treino-pro:v1:active:<id>`). Todo aluno, treino, sessão e medida tem identificador próprio, e a troca por código junta registros sem duplicar. É a base para uma futura sincronização.

## Caminho para o sistema de gestão de academia
Não faz parte desta versão. Exige servidor, contas com papéis (academia, professor, aluno), sincronização, consentimento e regras de LGPD para dados de saúde. Só depois entram matrículas, mensalidades, presença e agenda.

## Falta antes de publicar
Teste em aparelho Android real, cópia de segurança, aviso de descanso com a tela apagada, anúncios, política de privacidade e identificador definitivo.

## Roteiro de aceitação
1. Professor: cadastrar aluno, registrar medidas, usar o modelo A e B, editar um exercício e enviar.
2. Aluno, em outro aparelho: receber a mensagem, começar o treino A, marcar séries, fechar o app no meio e continuar.
3. Concluir e conferir se o próximo treino é o B.
4. Repetir o A com carga maior e conferir a nova maior carga e o gráfico.
5. Enviar a evolução e receber no cadastro do aluno. Receber de novo não pode duplicar.
6. Botão voltar do Android com um treino editado e não salvo deve pedir confirmação.
7. Teclado, modo escuro, fonte grande, tablet deitado e uso sem internet.
