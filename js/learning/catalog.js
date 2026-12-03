import { java21 } from './java21-week01.js';
import { java21Week02 } from './java21-week02.js';
import { java21Week03 } from './java21-week03.js';
import { java21Week04 } from './java21-week04.js';
import { java21Week05 } from './java21-week05.js';

import { java21Week06 } from './java21-week06.js';

import { java21Week16 } from './java21-week16.js';
import { java21Week15 } from './java21-week15.js';
import { java21Week14 } from './java21-week14.js';
import { java21Week13 } from './java21-week13.js';
import { java21Week12 } from './java21-week12.js';
import { java21Week11 } from './java21-week11.js';
import { java21Week10 } from './java21-week10.js';
import { java21Week09 } from './java21-week09.js';
import { java21Week08 } from './java21-week08.js';
import { java21Week07 } from './java21-week07.js';

export const publishedCourses = [{
  ...java21,
  catalogIcon: '☕︎',
  catalogDescription: 'Build Java programs, from your first line of code to object-oriented design.',
  volumes: [...java21.volumes.map((volume, index) => index === 0
    ? { ...volume, weeks: [...volume.weeks, java21Week02, java21Week03, java21Week04, java21Week05] }
    : volume), { id: 'java21-volume-ii', title: 'Volume II · Object-Oriented Programming', contentVersion: '1.0', weeks: [java21Week06, java21Week07, java21Week08, java21Week09] },
    { id: 'java21-volume-iii', title: 'Volume III · Collections Framework', contentVersion: '1.0', weeks: [java21Week10, java21Week11, java21Week12, java21Week13, java21Week14, java21Week15, java21Week16] }],
}];
