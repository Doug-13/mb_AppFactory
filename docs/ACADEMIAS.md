# Academias no TrainingUp

![Painel da academia, autorização do aluno, vínculo e dados compartilhados](imagens/academias.png)

O vínculo é opcional. Quem não se vincula usa o app completo. Exige conta (veja [CONTA.md](CONTA.md)) e internet.

## Como funciona
- **Cadastrar:** quem cadastra vira responsável e recebe um código de 8 caracteres. Até 5 academias por pessoa.
- **Professor:** usa o código para pedir entrada. Só vê alunos depois que o responsável aprova.
- **Aluno:** usa o mesmo código, confere o nome da academia e escolhe o que compartilhar. Começa com tudo desligado. Pode mudar ou sair quando quiser, e pode ter mais de uma academia.
- **Papéis por vínculo:** a mesma pessoa pode ser professora em uma academia e aluna em outra, ou na mesma.
- **Onde fica no app:** Ajustes, Academia. No modo professor, também no topo da lista de alunos.

## O que a academia vê
| Escolha do aluno | A academia vê |
|---|---|
| Nada ligado | Só o nome |
| Treinos feitos | Datas, exercícios, cargas e repetições dos 60 treinos mais recentes |
| Medidas do corpo | Peso, gordura e circunferências dos 60 registros mais recentes |

Nunca são enviados: observações, objetivo, altura, atividades fora da ficha, passos e os alunos que a pessoa cadastra como professora.

## Privacidade no banco
- As tabelas `gyms`, `gym_staff` e `gym_students` guardam só os vínculos e o momento de cada autorização. Treinos e medidas não são copiados: são lidos na hora em `app_records`. Desligar a autorização ou sair corta o acesso na leitura seguinte.
- Ninguém lê as tabelas direto. Tudo passa pelas funções `gym_*` e `my_gyms`, que conferem quem chama. O verificador do Supabase avisa que usuários conectados podem executar funções `security definer`, e isso é intencional.
- O app não guarda dados de alunos vinculados no aparelho do professor.
- **Exclusão de conta:** a do aluno remove os vínculos. A do responsável exclui a academia dele, e os alunos mantêm seus dados.
- `tests/gyms.test.cjs` roda as migrações em um Postgres local e testa o isolamento entre academias, a aprovação, a retirada da autorização e a exclusão de contas.

## Código
Banco em `supabase/migrations/*_academias.sql`, regras em `packages/training/gym.js`, rede em `apps/treino-pro/src/gyms.tsx` e telas em `src/screens/Gyms.tsx`, `GymPanel.tsx` e `GymStudent.tsx`.

## Remover do banco
Apaga todas as academias e vínculos. Contas e históricos não mudam.

```sql
drop table public.gym_students, public.gym_staff, public.gyms cascade;
do $$ declare f record; begin
  for f in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and (p.proname like 'gym\_%' or p.proname = 'my_gyms')
  loop execute format('drop function %s', f.sig); end loop;
end; $$;
```

## Falta
- Enviar o treino do professor direto para o aluno vinculado. Hoje continua por mensagem com código.
- Passar a academia para outro responsável.
- Incluir o compartilhamento com academias na política de privacidade e no formulário de segurança de dados da Play Store.
- Menores de idade: definir o consentimento dos responsáveis antes de publicar.
- Gestão: presença, avisos, matrículas e cobrança.
