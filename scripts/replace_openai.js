const fs = require('fs');
const path = require('path');
function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else if (file.endsWith('.js')) {
      results.push(file);
    }
  });
  return results;
}
const files = walk('src');
let count = 0;
files.forEach(file => {
  if(file.includes('difyClient.js')) return;
  const content = fs.readFileSync(file, 'utf8');
  if(content.includes('import OpenAI from "openai"')) {
    fs.writeFileSync(file, content.replace(/import OpenAI from "openai"/g, 'import OpenAI from "@/lib/difyClient"'), 'utf8');
    console.log('Updated', file);
    count++;
  }
});
console.log('Total fixed:', count);
