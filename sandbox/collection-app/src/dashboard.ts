export type Transaction = { id: number; day: string; due: number; paid: number; state: string };
export type Candidate = 'received_totals' | 'settled_only';

export function reportedReceived(rows: Transaction[]) {
  return rows.reduce((total, row) => total + row.due, 0);
}

// Pre-reviewed functional alternatives. The test harness evaluates these without modifying source.
export const candidates = {
  received_totals: {
    line: '  return rows.reduce((total, row) => total + row.paid, 0);',
    calculate: (rows: Transaction[]) => rows.reduce((total, row) => total + row.paid, 0),
  },
  settled_only: {
    line: "  return rows.reduce((total, row) => total + (row.state === 'settled' ? row.paid : 0), 0);",
    calculate: (rows: Transaction[]) => rows.reduce((total, row) => total + (row.state === 'settled' ? row.paid : 0), 0),
  },
};
