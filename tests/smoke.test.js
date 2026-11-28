import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('static game entry loads local code and has desktop and touch controls',async()=>{
  const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
  const css=await readFile(new URL('../style.css',import.meta.url),'utf8');
  const game=await readFile(new URL('../src/game.js',import.meta.url),'utf8');
  assert.match(html,/type="module" src="src\/game\.js"/);
  assert.match(html,/data-dir="up"/);
  assert.match(css,/touch-action/);
  assert.match(css,/@media\(max-width:700px\),\(pointer:coarse\)/);
  assert.match(game,/requestAnimationFrame\(tick\)/);
  assert.doesNotMatch(html,/https?:\/\//);
  assert.doesNotMatch(css,/https?:\/\//);
});
