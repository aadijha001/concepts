// Second layer for every topic: { adv: [[heading, html]], ex: { q, s }, use: [[where, text]], ask: [[q, a]], sum: [text] }
import cs1 from './cs1.js';
import cs2 from './cs2.js';
import cs3 from './cs3.js';
import toc from './toc.js';
import net from './net.js';
import dbms from './dbms.js';
import dld from './dld.js';

export const MORE = { ...cs1, ...cs2, ...cs3, ...toc, ...net, ...dbms, ...dld };
