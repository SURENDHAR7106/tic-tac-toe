import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/")({
  component: Index,
});

type Cell = "X" | "O" | null;
type Board = Cell[];

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function winner(b: Board): Cell | "draw" | null {
  for (const [a, c, d] of LINES) {
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  }
  return b.every(Boolean) ? "draw" : null;
}

// Minimax with alpha-beta pruning. AI is "O", human is "X".
function minimax(b: Board, isAI: boolean, alpha: number, beta: number): number {
  const w = winner(b);
  if (w === "O") return 1;
  if (w === "X") return -1;
  if (w === "draw") return 0;

  if (isAI) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = "O";
        best = Math.max(best, minimax(b, false, alpha, beta));
        b[i] = null;
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (!b[i]) {
        b[i] = "X";
        best = Math.min(best, minimax(b, true, alpha, beta));
        b[i] = null;
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  }
}

function bestMove(b: Board): number {
  let bestScore = -Infinity;
  let move = -1;
  for (let i = 0; i < 9; i++) {
    if (!b[i]) {
      b[i] = "O";
      const score = minimax(b, false, -Infinity, Infinity);
      b[i] = null;
      if (score > bestScore) {
        bestScore = score;
        move = i;
      }
    }
  }
  return move;
}

function Index() {
  const [board, setBoard] = useState<Board>(Array(9).fill(null));
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [score, setScore] = useState({ human: 0, ai: 0, draw: 0 });

  const result = useMemo(() => winner(board), [board]);
  const winningLine = useMemo(() => {
    for (const line of LINES) {
      const [a, c, d] = line;
      if (board[a] && board[a] === board[c] && board[a] === board[d]) return line;
    }
    return null;
  }, [board]);

  function reset(keepScore = true) {
    setBoard(Array(9).fill(null));
    setTurn("X");
    if (!keepScore) setScore({ human: 0, ai: 0, draw: 0 });
  }

  function handleClick(i: number) {
    if (board[i] || result || turn !== "X") return;
    const next = [...board];
    next[i] = "X";
    const w = winner(next);
    setBoard(next);

    if (w) {
      finalize(w);
      return;
    }
    setTurn("O");
    // AI move
    setTimeout(() => {
      const aiBoard = [...next];
      const move = bestMove(aiBoard);
      if (move >= 0) aiBoard[move] = "O";
      setBoard(aiBoard);
      const w2 = winner(aiBoard);
      if (w2) finalize(w2);
      else setTurn("X");
    }, 250);
  }

  function finalize(w: Cell | "draw") {
    setScore((s) => ({
      human: s.human + (w === "X" ? 1 : 0),
      ai: s.ai + (w === "O" ? 1 : 0),
      draw: s.draw + (w === "draw" ? 1 : 0),
    }));
  }

  const status =
    result === "X" ? "You win!" :
    result === "O" ? "AI wins" :
    result === "draw" ? "Draw" :
    turn === "X" ? "Your turn (X)" : "AI thinking…";

  return (
    <main className="min-h-screen bg-background text-foreground flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <header className="text-center mb-8">
          <h1 className="text-4xl font-bold tracking-tight">Tic-Tac-Toe</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            You (X) vs. Unbeatable AI (O) — Minimax + Alpha-Beta
          </p>
        </header>

        <div className="grid grid-cols-3 gap-3 mb-6 text-center">
          <div className="rounded-lg bg-secondary p-3">
            <div className="text-xs text-muted-foreground">You</div>
            <div className="text-2xl font-semibold">{score.human}</div>
          </div>
          <div className="rounded-lg bg-secondary p-3">
            <div className="text-xs text-muted-foreground">Draw</div>
            <div className="text-2xl font-semibold">{score.draw}</div>
          </div>
          <div className="rounded-lg bg-secondary p-3">
            <div className="text-xs text-muted-foreground">AI</div>
            <div className="text-2xl font-semibold">{score.ai}</div>
          </div>
        </div>

        <div className="text-center mb-4 h-6 font-medium">{status}</div>

        <div className="grid grid-cols-3 gap-2 aspect-square">
          {board.map((cell, i) => {
            const isWin = winningLine?.includes(i);
            return (
              <button
                key={i}
                onClick={() => handleClick(i)}
                disabled={!!cell || !!result || turn !== "X"}
                className={`rounded-xl border border-border text-5xl font-bold transition-all
                  flex items-center justify-center
                  ${isWin ? "bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}
                  ${cell === "X" ? "text-primary" : ""}
                  ${cell === "O" && !isWin ? "text-destructive" : ""}
                  disabled:cursor-not-allowed`}
                aria-label={`Cell ${i + 1}${cell ? `, ${cell}` : ", empty"}`}
              >
                {cell}
              </button>
            );
          })}
        </div>

        <div className="flex gap-2 mt-6">
          <button
            onClick={() => reset(true)}
            className="flex-1 rounded-md bg-primary text-primary-foreground px-4 py-2 font-medium hover:bg-primary/90 transition"
          >
            New round
          </button>
          <button
            onClick={() => reset(false)}
            className="flex-1 rounded-md border border-border bg-card px-4 py-2 font-medium hover:bg-accent transition"
          >
            Reset score
          </button>
        </div>
      </div>
    </main>
  );
}
