export class TransactionContext {
    private afterCommitCallbacks: Array<() => Promise<void>> = [];

    /**
     * Register a callback to run after transaction commits.
     * If no transaction is active, runs immediately.
     */
    onAfterCommit(callback: () => Promise<void>) {
        this.afterCommitCallbacks.push(callback);
    }

    async flush() {
        // Fire and forget — jangan await, response tidak perlu tunggu delivery
        Promise.allSettled(
            this.afterCommitCallbacks.map(cb => cb())
        ).then(results => {
            results.forEach((result, i) => {
                if (result.status === 'rejected') {
                    console.error(`After-commit callback ${i} failed:`, result.reason);
                }
            });
        });

        this.afterCommitCallbacks = [];
    }
}