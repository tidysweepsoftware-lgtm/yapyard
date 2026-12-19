// Prints what the connection check sees on this PC, without addresses. It changes nothing.
import { firewall, look } from '../src/main/netcheck.js'; import { Router } from '../src/main/router.js';
const t = Date.now(), r = new Router(); console.log(JSON.stringify(await look(r)), Date.now() - t, 'ms'); if (process.argv[2]) console.log('that program:', JSON.stringify(await firewall(process.argv[2])));
