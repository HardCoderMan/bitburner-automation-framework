import {readFileSync,existsSync} from 'node:fs';
import {VERSION} from '../../Core/Version/version.js';
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const manifest=JSON.parse(readFileSync('manifest.json','utf8'));
const tag=process.argv[2];
if (!/^v\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(tag??'')||tag!==`v${VERSION}`||pkg.version!==VERSION||manifest.version!==VERSION) throw Error('Tag, package, manifest and runtime version must agree');
if (!VERSION.includes('-')&&(!existsSync('LICENSE')||!existsSync('Docs/RELEASE-ACCEPTANCE.md'))) throw Error('Stable draft requires license and reviewed acceptance evidence');
console.log(`Version checks passed for ${tag}; this is not release certification.`);
