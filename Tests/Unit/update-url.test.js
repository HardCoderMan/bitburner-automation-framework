import test from 'node:test';
import assert from 'node:assert/strict';
import {updateDownloadUrl} from '../../Tools/Updater/updater.js';
test('mutable manifest request bypasses stale cached URL',()=>{assert.match(updateDownloadUrl('main','manifest.json',7,100),/manifest\.json\?baf=100-7$/);assert.notEqual(updateDownloadUrl('main','manifest.json',7,100),updateDownloadUrl('main','manifest.json',7,101));});
test('pinned references and payload paths remain unchanged',()=>{const sha='a'.repeat(40);assert.ok(updateDownloadUrl(sha,'manifest.json',7,100).endsWith('/'+sha+'/manifest.json'));assert.ok(updateDownloadUrl('main','Core/Version/version.js',7,100).endsWith('/main/Core/Version/version.js'));});
