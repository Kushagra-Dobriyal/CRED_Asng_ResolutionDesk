import { databasePath } from './config.ts';
import { Store } from './store.ts';

const db = new Store(databasePath);
db.seed();
db.close();
console.log('Seeded synthetic demo accounts, collection ledger and knowledge.');
