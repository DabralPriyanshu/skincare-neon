import pg from "pg";

/**
 * Neon closes idle connections when it goes to sleep. Without a listener, pg turns that into an uncaught
 * error that stops the server; here the dead connection is dropped and the next query opens a new one.
 */
class ResilientPool extends pg.Pool {
  constructor(options?: pg.PoolConfig) {
    super(options);
    this.on("error", (err) => console.warn(`[db] idle connection closed: ${err.message}`));
  }
}

export const resilientPg = { ...pg, Pool: ResilientPool } as unknown as typeof pg;
