# Carteirinha Dengue

Crie um aplicativo mobile-first instalável (PWA, com manifest, ícone e service worker) chamado "Carteirinha Dengue", em português do Brasil. Stack: React + TypeScript + Tailwind, com Supabase (Auth, PostgreSQL e Storage). Interface limpa, com barra de navegação inferior, pensada para celular, com tema claro e escuro.

OBJETIVO
Uma carteirinha de saúde pessoal em que a pessoa lê o resultado de um teste de dengue em fita colorimétrica (a fita inteira muda de cor, como fita de glicose) usando a câmera, e guarda histórico e exames. É um protótipo acadêmico, não um dispositivo médico.

ESCOPO DESTA ENTREGA (faça só isto agora)
Etapa 1: leitor de fita. Etapa 2: login, carteirinha e exames. NÃO implemente consultas nem mapa ainda.

ETAPA 1: LEITOR DE FITA (tela principal)
- Câmera traseira via getUserMedia (facingMode environment) com um quadrado branco de enquadramento no centro, ocupando 25% do lado menor da imagem.
- Botão alternativo "Enviar foto" (input file com capture) caso a câmera esteja indisponível.
- Medição: média dos pixels do quadrado central, tirada ao longo de 10 quadros (intervalo de 60 ms) para reduzir ruído.
- Botão "Calibrar branco": mede um papel branco no quadrado e guarda os canais RGB do branco na sessão (não persiste). Quando existir, toda medição é corrigida canal a canal: valor * 255 / branco[canal], limitado a 255.
- Calibração de referências: o usuário mede uma fita que sabe ser negativa e salva como "negativo", e faz o mesmo com uma positiva. As duas ficam salvas por usuário no banco.
- Conversão RGB para LAB (sRGB, iluminante D65). Distância de cor = ΔE76 (distância euclidiana em LAB).
- Classificação, com dn = distância ao negativo e dp = distância ao positivo, m = min(dn, dp) e o = max(dn, dp):
  - Sem as duas referências salvas: mostrar só a cor medida e pedir calibração.
  - Se m > 25: "Inconclusivo" (cor longe das referências).
  - Se m / o > 0.7: "Inconclusivo" (cor entre as duas).
  - Senão: "Negativo" se dn < dp, "Positivo" caso contrário.
- Resultado em destaque: texto grande, amostra da cor medida e faixa lateral verde (negativo), vermelha (positivo) ou amarela (inconclusivo). Mostrar também as duas distâncias.
- Colocar TODA a lógica de cor (média, correção de branco, RGB para LAB, ΔE, classificação) em um arquivo separado src/lib/colorUtils.ts, em funções puras e sem dependência de React, para ser testável e não se perder se as telas forem regeneradas. Os limites 25 e 0.7 devem ser constantes nomeadas no topo do arquivo.
- Após cada medição, salvar em testes_dengue (se logado).

ETAPA 2: LOGIN, CARTEIRINHA E EXAMES
- Login por e-mail/senha e Google (Supabase Auth). Pode medir sem conta, mas só salva histórico logado.
- Tela "Carteirinha": apelido do usuário e o histórico de testes (data, cor, resultado, se o branco foi calibrado), em ordem do mais recente.
- Tela "Exames": enviar PDF ou foto de exame (bucket privado "exames"), com tipo, data do exame e observação. Listar, visualizar e excluir.
- Em Configurações: botão "Excluir minha conta e todos os meus dados".

BANCO (PostgreSQL / Supabase), com RLS ATIVA em todas as tabelas
Cada usuário só pode ler, inserir, alterar e apagar linhas em que user_id = auth.uid().
- profiles(id uuid pk references auth.users, apelido text, created_at)
- calibracoes(id, user_id, tipo text check in ('negativo','positivo'), r, g, b, lab_l, lab_a, lab_b, created_at); uma linha por usuário e tipo (upsert)
- testes_dengue(id, user_id, r, g, b, lab_l, lab_a, lab_b, resultado text check in ('negativo','positivo','inconclusivo'), branco_calibrado boolean, created_at)
- exames(id, user_id, tipo text, data_exame date, arquivo_path text, observacao text, created_at)
- Storage: bucket privado "exames", com policy permitindo acesso apenas à pasta cujo nome é o auth.uid() do usuário.

PRIVACIDADE (dados sensíveis, LGPD)
- Não pedir nome completo, CPF nem endereço. Usar apenas e-mail e apelido.
- Na primeira abertura, mostrar tela de consentimento clara sobre quais dados são guardados.
- Rodapé fixo e aviso na tela de resultado: "Protótipo acadêmico. Não substitui exame laboratorial nem avaliação médica. Em caso de sintomas, procure um serviço de saúde."

QUALIDADE
- Tratar erros de câmera, permissão negada e falta de rede com mensagens amigáveis.
- Estados de carregamento e vazio em todas as listas.
- Código organizado em src/lib, src/components e src/pages, com TypeScript estrito.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a1d010aa-84f2-4fa8-ad58-9a6d53178d5a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
