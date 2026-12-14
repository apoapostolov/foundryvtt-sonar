import { runParallel } from '../src/operationRunner.ts';

const items = Array.from({ length: 20 }, (_, index) => index);
let active = 0;
let maxActive = 0;
let completed = 0;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

await runParallel(items, 5, async () => {
  active += 1;
  maxActive = Math.max(maxActive, active);
  await wait(10);
  active -= 1;
  completed += 1;
});

console.log(JSON.stringify({ maxActive, completed }));
process.exit(maxActive === 5 && completed === items.length ? 0 : 1);
