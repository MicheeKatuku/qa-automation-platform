import { spawn, type ChildProcess } from 'node:child_process';
import net from 'node:net';

export interface LocalServiceOptions {
  /** Nom lisible, utilisé dans les messages d'erreur. */
  name: string;
  command: string;
  args: string[];
  /** URL interrogée jusqu'à obtenir une réponse 2xx. */
  healthUrl: string;
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  startupTimeoutMs?: number;
}

/** Réserve un port TCP libre sur la boucle locale (attribué par le système). */
export function findFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') resolve(address.port);
        else reject(new Error('Port libre introuvable'));
      });
    });
  });
}

/**
 * Service local démarré par les tests (serveur d'API de démonstration, mock, stub…).
 *
 * Démarrer un service par worker isole totalement les workers parallèles : aucun état partagé,
 * aucune course entre tests. Le processus est arrêté proprement en fin de worker, et tué si le
 * worker lui-même s'arrête brutalement.
 */
export class LocalService {
  private readonly logs: string[] = [];
  private readonly killOnExit = () => this.child.kill('SIGKILL');

  private constructor(
    private readonly child: ChildProcess,
    readonly options: LocalServiceOptions,
  ) {
    const keep = (chunk: Buffer) => {
      this.logs.push(...chunk.toString().split('\n').filter(Boolean));
      if (this.logs.length > 200) this.logs.splice(0, this.logs.length - 200);
    };
    child.stdout?.on('data', keep);
    child.stderr?.on('data', keep);
    process.once('exit', this.killOnExit);
  }

  static async start(options: LocalServiceOptions): Promise<LocalService> {
    const child = spawn(options.command, options.args, {
      cwd: options.cwd,
      env: options.env ?? process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const service = new LocalService(child, options);
    await service.waitUntilHealthy(options.startupTimeoutMs ?? 15_000);
    return service;
  }

  get recentLogs(): string {
    return this.logs.join('\n');
  }

  private async waitUntilHealthy(timeoutMs: number): Promise<void> {
    const deadline = Date.now() + timeoutMs;
    let lastError = '';
    while (Date.now() < deadline) {
      if (this.child.exitCode !== null) {
        throw new Error(
          `${this.options.name} s'est arrêté au démarrage (code ${this.child.exitCode}).\n${this.recentLogs}`,
        );
      }
      try {
        const response = await fetch(this.options.healthUrl, { signal: AbortSignal.timeout(1_000) });
        if (response.ok) return;
        lastError = `HTTP ${response.status}`;
      } catch (error) {
        lastError = (error as Error).message;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    await this.stop();
    throw new Error(
      `${this.options.name} n'a pas répondu sur ${this.options.healthUrl} en ${timeoutMs} ms (${lastError}).\n${this.recentLogs}`,
    );
  }

  async stop(): Promise<void> {
    process.removeListener('exit', this.killOnExit);
    if (this.child.exitCode !== null || this.child.signalCode !== null) return;
    const exited = new Promise<void>((resolve) => this.child.once('exit', () => resolve()));
    this.child.kill('SIGTERM');
    const timer = setTimeout(() => this.child.kill('SIGKILL'), 3_000);
    await exited;
    clearTimeout(timer);
  }
}
