import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('both legal documents are embedded verbatim and separate static pages remain',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 for(const id of ['terms','privacy']){
  const page=readFileSync(new URL('../public/'+id+'.html',import.meta.url),'utf8');
  const body=page.match(/<div class="box">([\s\S]*?)<\/div>/)[1].trim();
  assert.ok(html.includes('<article class="legal-body">'+body+'</article>'));
  assert.ok(html.includes('data-screen="'+id+'"'));
  assert.ok(html.includes('data-nav="'+id+'"'));
 }
});
