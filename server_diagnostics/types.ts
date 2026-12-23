// Общие типы встроенного раннера автотестов для вкладки «Автотесты» в админке.

export interface DiagnosticCheckResult {
  name: string;
  ok: boolean;
  durationMs: number;
  detail?: string;
}

export interface DiagnosticSuiteResult {
  id: string;
  title: string;
  description: string;
  passed: number;
  failed: number;
  durationMs: number;
  checks: DiagnosticCheckResult[];
}

export interface DiagnosticSuiteDef {
  id: string;
  title: string;
  description: string;
  checks: Array<{
    name: string;
    run: (baseUrl: string) => void | Promise<void>;
  }>;
}

export async function withIsolatedServer(
  app: any,
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise<void>((resolve, reject) => {
      server.once("listening", () => resolve());
      server.once("error", reject);
    });
    const addr = server.address();
    const port = addr && typeof addr === "object" ? addr.port : 0;
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  }
}
