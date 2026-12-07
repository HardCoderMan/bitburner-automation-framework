import test from 'node:test';
import assert from 'node:assert/strict';
import {validResumeProfile} from '../../Manager/Augmentation/reset-resume.js';
import {resetAuthorized} from '../../Manager/Augmentation/reset-manager.js';
test('reset resume profile requires an enabled module and string stock arguments',()=>{assert.equal(validResumeProfile({enabled:{batch:true},stockArgs:[]}),true);assert.equal(validResumeProfile({enabled:{batch:false},stockArgs:[]}),false);assert.equal(validResumeProfile({enabled:{batch:1},stockArgs:[]}),false);assert.equal(validResumeProfile({enabled:{batch:true},stockArgs:[123]}),false);});
test('final automatic reset threshold must still be authorized',()=>{const policy={autoInstallAugmentations:true,augmentationResetMinimum:10};assert.equal(resetAuthorized('--auto',false,policy,10),true);assert.equal(resetAuthorized('--auto',false,policy,9),false);assert.equal(resetAuthorized('--install',true,policy,1),true);assert.equal(resetAuthorized('--install',true,policy,0),false);});
