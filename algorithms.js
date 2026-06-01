/* =========================================================================
 * algorithms.js
 * The knowledge base + animation "frame" generators for Algorithm Explorer.
 *
 * Each algorithm describes itself (what / how / complexity / code / use cases)
 * and exposes build() -> { frames, meta } where `frames` is a list of state
 * snapshots that visualizers.js knows how to draw.
 * ========================================================================= */

/* ---------- small shared helpers ---------- */
function randomArray(n = 22, max = 100) {
  const a = [];
  for (let i = 0; i < n; i++) a.push(2 + Math.floor(Math.random() * (max - 2)));
  return a;
}

// Build a "bars" snapshot: an array plus a per-index state map.
function barSnapshot(arr, overrides, note) {
  const states = arr.map(() => "idle");
  if (overrides) {
    for (const key in overrides) {
      for (const idx of overrides[key]) if (idx >= 0 && idx < states.length) states[idx] = key;
    }
  }
  return { array: arr.slice(), states, note };
}

// Build a "cells" snapshot.
function cellSnapshot(values, stateMap, note, opts = {}) {
  const states = values.map(() => "idle");
  if (stateMap) {
    for (const key in stateMap) {
      for (const idx of stateMap[key]) if (idx >= 0 && idx < states.length) states[idx] = key;
    }
  }
  return { values: values.slice(), states, note, labels: opts.labels, caption: opts.caption };
}

/* =========================================================================
 *  THE CATALOG
 * ========================================================================= */
const ALGORITHMS = [
  /* ----------------------------------------------------------------- *
   * 1. BUBBLE SORT
   * ----------------------------------------------------------------- */
  {
    id: "bubble-sort",
    name: "Bubble Sort",
    category: "Sorting",
    icon: "🫧",
    tagline: "Repeatedly swap neighbours until the list is in order.",
    what:
      "Bubble Sort walks through a list again and again, comparing each pair of " +
      "neighbouring items and swapping them when they are out of order. With every " +
      "full pass the largest remaining value “bubbles” to its final position at the " +
      "end — which is exactly where the name comes from.",
    how: [
      "Start at the beginning of the list.",
      "Compare the current item with the one next to it.",
      "If they are in the wrong order, swap them.",
      "Move one step to the right and repeat to the end of the unsorted region.",
      "After each pass the next-largest value is locked in place; repeat until no swaps are needed.",
    ],
    complexity: { time: "O(n²) worst & average · O(n) best (already sorted)", space: "O(1) — sorts in place", stable: "Stable" },
    code: {
      lang: "JavaScript",
      source:
`function bubbleSort(a) {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    // Largest of the unsorted region bubbles to the end each pass
    for (let j = 0; j < n - 1 - i; j++) {
      if (a[j] > a[j + 1]) {
        [a[j], a[j + 1]] = [a[j + 1], a[j]];
        swapped = true;
      }
    }
    if (!swapped) break; // already sorted — early exit
  }
  return a;
}`,
    },
    useCases: [
      "Teaching the concept of sorting — it is the classic “first sort” because it is so visual.",
      "Tiny or nearly-sorted datasets where its simplicity beats the overhead of fancier sorts.",
      "Detecting whether a list is already sorted in a single O(n) pass (the early-exit trick).",
    ],
    vizType: "bars",
    build() {
      const a = randomArray();
      const n = a.length;
      const frames = [];
      const sorted = [];
      frames.push(barSnapshot(a, { sorted }, "Unsorted list — let's bubble the big values to the right."));
      for (let i = 0; i < n - 1; i++) {
        let swapped = false;
        for (let j = 0; j < n - 1 - i; j++) {
          frames.push(barSnapshot(a, { compare: [j, j + 1], sorted }, `Compare ${a[j]} and ${a[j + 1]}.`));
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            swapped = true;
            frames.push(barSnapshot(a, { swap: [j, j + 1], sorted }, `${a[j]} < ${a[j + 1]} → swap.`));
          }
        }
        sorted.unshift(n - 1 - i);
        frames.push(barSnapshot(a, { sorted }, `Position ${n - i} is locked in.`));
        if (!swapped) break;
      }
      for (let k = 0; k < n; k++) if (!sorted.includes(k)) sorted.push(k);
      frames.push(barSnapshot(a, { sorted: a.map((_, i) => i) }, "Sorted! Every value is in its final place."));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 2. INSERTION SORT
   * ----------------------------------------------------------------- */
  {
    id: "insertion-sort",
    name: "Insertion Sort",
    category: "Sorting",
    icon: "🃏",
    tagline: "Build a sorted hand one card at a time.",
    what:
      "Insertion Sort grows a sorted region on the left, one element at a time. It " +
      "picks the next value and slides it leftwards past every larger value until it " +
      "drops into the right slot — exactly how most people sort a hand of playing cards.",
    how: [
      "Treat the first element as a sorted region of size one.",
      "Take the next element (the “key”).",
      "Shift every larger element in the sorted region one slot to the right.",
      "Drop the key into the gap that opens up.",
      "Repeat until every element has been inserted.",
    ],
    complexity: { time: "O(n²) worst & average · O(n) best", space: "O(1) — in place", stable: "Stable" },
    code: {
      lang: "JavaScript",
      source:
`function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    const key = a[i];
    let j = i - 1;
    // Slide larger values right to open a gap for the key
    while (j >= 0 && a[j] > key) {
      a[j + 1] = a[j];
      j--;
    }
    a[j + 1] = key;
  }
  return a;
}`,
    },
    useCases: [
      "Small lists and the base case inside hybrid sorts like Timsort and Introsort.",
      "Streaming / online data — you can insert new values into an already-sorted list cheaply.",
      "Nearly-sorted data, where it runs in almost linear time.",
    ],
    vizType: "bars",
    build() {
      const a = randomArray();
      const frames = [];
      frames.push(barSnapshot(a, { sorted: [0] }, "The first card is a sorted hand of one."));
      for (let i = 1; i < a.length; i++) {
        const key = a[i];
        const sortedRegion = () => Array.from({ length: i }, (_, k) => k);
        frames.push(barSnapshot(a, { pivot: [i], sorted: sortedRegion() }, `Pick up ${key} and find where it belongs.`));
        let j = i - 1;
        while (j >= 0 && a[j] > key) {
          frames.push(barSnapshot(a, { compare: [j], pivot: [j + 1], sorted: sortedRegion() }, `${a[j]} > ${key} → shift it right.`));
          a[j + 1] = a[j];
          j--;
        }
        a[j + 1] = key;
        frames.push(barSnapshot(a, { sorted: Array.from({ length: i + 1 }, (_, k) => k) }, `Drop ${key} into place.`));
      }
      frames.push(barSnapshot(a, { sorted: a.map((_, i) => i) }, "The whole hand is sorted."));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 3. SELECTION SORT
   * ----------------------------------------------------------------- */
  {
    id: "selection-sort",
    name: "Selection Sort",
    category: "Sorting",
    icon: "🔎",
    tagline: "Find the smallest, put it first, repeat.",
    what:
      "Selection Sort scans the unsorted region to find the smallest value, then swaps " +
      "it into the next sorted slot. It makes few swaps (at most n−1) but always does the " +
      "full O(n²) number of comparisons.",
    how: [
      "Point at the first unsorted slot.",
      "Scan the rest of the list to find the minimum value.",
      "Swap that minimum into the current slot.",
      "Advance the boundary of the sorted region by one.",
      "Repeat until the list is sorted.",
    ],
    complexity: { time: "O(n²) in all cases", space: "O(1) — in place", stable: "Not stable" },
    code: {
      lang: "JavaScript",
      source:
`function selectionSort(a) {
  const n = a.length;
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    for (let j = i + 1; j < n; j++) {
      if (a[j] < a[min]) min = j;
    }
    if (min !== i) [a[i], a[min]] = [a[min], a[i]];
  }
  return a;
}`,
    },
    useCases: [
      "Situations where writes are far more expensive than reads (it minimises swaps).",
      "Small datasets or memory-constrained systems needing a simple in-place sort.",
      "Teaching the idea of an invariant: “everything left of i is already final”.",
    ],
    vizType: "bars",
    build() {
      const a = randomArray();
      const n = a.length;
      const frames = [];
      const sorted = [];
      frames.push(barSnapshot(a, {}, "Find the smallest value and bring it to the front."));
      for (let i = 0; i < n - 1; i++) {
        let min = i;
        frames.push(barSnapshot(a, { min: [min], sorted }, `Assume ${a[min]} is the smallest of the rest.`));
        for (let j = i + 1; j < n; j++) {
          frames.push(barSnapshot(a, { compare: [j], min: [min], sorted }, `Is ${a[j]} smaller than ${a[min]}?`));
          if (a[j] < a[min]) {
            min = j;
            frames.push(barSnapshot(a, { min: [min], sorted }, `New smallest: ${a[min]}.`));
          }
        }
        if (min !== i) [a[i], a[min]] = [a[min], a[i]];
        sorted.push(i);
        frames.push(barSnapshot(a, { sorted }, `Lock ${a[i]} into slot ${i + 1}.`));
      }
      frames.push(barSnapshot(a, { sorted: a.map((_, i) => i) }, "Sorted."));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 4. QUICK SORT
   * ----------------------------------------------------------------- */
  {
    id: "quick-sort",
    name: "Quick Sort",
    category: "Sorting",
    icon: "⚡",
    tagline: "Divide and conquer around a pivot.",
    what:
      "Quick Sort picks a “pivot” and partitions the list so that smaller values land " +
      "on its left and larger values on its right. The pivot is now in its final spot, and " +
      "the algorithm recurses on each side. On average it is one of the fastest comparison sorts.",
    how: [
      "Choose a pivot (here, the last element of the range).",
      "Partition: walk through the range moving values smaller than the pivot to the left.",
      "Swap the pivot into the boundary — it is now in its final position.",
      "Recursively quick-sort the left and right sub-ranges.",
      "Base case: ranges of size 0 or 1 are already sorted.",
    ],
    complexity: { time: "O(n log n) average · O(n²) worst (bad pivots)", space: "O(log n) recursion stack", stable: "Not stable" },
    code: {
      lang: "JavaScript",
      source:
`function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a;
  const pivot = a[hi];
  let i = lo;                       // boundary of "< pivot" region
  for (let j = lo; j < hi; j++) {
    if (a[j] < pivot) {
      [a[i], a[j]] = [a[j], a[i]];
      i++;
    }
  }
  [a[i], a[hi]] = [a[hi], a[i]];    // pivot to its final place
  quickSort(a, lo, i - 1);
  quickSort(a, i + 1, hi);
  return a;
}`,
    },
    useCases: [
      "General-purpose in-memory sorting — the default in many standard libraries.",
      "The partition step alone powers “quickselect”, which finds the k-th smallest element.",
      "Systems where cache-friendly, in-place sorting matters more than worst-case guarantees.",
    ],
    vizType: "bars",
    build() {
      const a = randomArray(18);
      const frames = [];
      const sorted = [];
      frames.push(barSnapshot(a, {}, "Quick Sort: partition around a pivot, then recurse."));
      const qs = (lo, hi) => {
        if (lo > hi) return;
        if (lo === hi) { sorted.push(lo); return; }
        const pivotVal = a[hi];
        frames.push(barSnapshot(a, { pivot: [hi], sorted }, `Pivot = ${pivotVal} (range ${lo}–${hi}).`));
        let i = lo;
        for (let j = lo; j < hi; j++) {
          frames.push(barSnapshot(a, { compare: [j], pivot: [hi], min: [i], sorted }, `Is ${a[j]} < pivot ${pivotVal}?`));
          if (a[j] < pivotVal) {
            if (i !== j) [a[i], a[j]] = [a[j], a[i]];
            frames.push(barSnapshot(a, { swap: [i, j], pivot: [hi], sorted }, `Yes → move it left.`));
            i++;
          }
        }
        [a[i], a[hi]] = [a[hi], a[i]];
        sorted.push(i);
        frames.push(barSnapshot(a, { sorted }, `Pivot ${pivotVal} settles into its final slot.`));
        qs(lo, i - 1);
        qs(i + 1, hi);
      };
      qs(0, a.length - 1);
      frames.push(barSnapshot(a, { sorted: a.map((_, i) => i) }, "Sorted."));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 5. MERGE SORT
   * ----------------------------------------------------------------- */
  {
    id: "merge-sort",
    name: "Merge Sort",
    category: "Sorting",
    icon: "🪢",
    tagline: "Split in half, sort each, merge them back.",
    what:
      "Merge Sort splits the list in half over and over until each piece has a single " +
      "element, then merges those pieces back together in order. The merge step is the " +
      "clever part: two already-sorted runs combine into one in a single linear pass. It " +
      "guarantees O(n log n) every time.",
    how: [
      "Divide the list into two halves.",
      "Recursively merge-sort each half.",
      "Merge the two sorted halves by repeatedly taking the smaller front element.",
      "A single element is already sorted — that is the base case.",
      "The final merge produces the fully sorted list.",
    ],
    complexity: { time: "O(n log n) in all cases", space: "O(n) — needs a temp buffer", stable: "Stable" },
    code: {
      lang: "JavaScript",
      source:
`function mergeSort(a) {
  if (a.length <= 1) return a;
  const mid = a.length >> 1;
  const left = mergeSort(a.slice(0, mid));
  const right = mergeSort(a.slice(mid));
  // Merge two sorted runs into one
  const out = [];
  let i = 0, j = 0;
  while (i < left.length && j < right.length) {
    out.push(left[i] <= right[j] ? left[i++] : right[j++]);
  }
  return out.concat(left.slice(i)).concat(right.slice(j));
}`,
    },
    useCases: [
      "Sorting linked lists, where it needs no random access and stays O(n log n).",
      "External sorting of data too big for RAM (merge runs streamed from disk).",
      "Anywhere a guaranteed worst-case and stable ordering is required.",
    ],
    vizType: "bars",
    build() {
      const a = randomArray(16);
      const work = a.slice();
      const frames = [];
      frames.push(barSnapshot(work, {}, "Merge Sort: split down to single elements, then merge upward."));
      const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k);
      const msort = (lo, hi) => {
        if (lo >= hi) return;
        const mid = (lo + hi) >> 1;
        frames.push(barSnapshot(work, { pivot: range(lo, hi) }, `Split range ${lo}–${hi}.`));
        msort(lo, mid);
        msort(mid + 1, hi);
        // merge
        const merged = [];
        let i = lo, j = mid + 1;
        while (i <= mid && j <= hi) {
          frames.push(barSnapshot(work, { compare: [i, j], pivot: range(lo, hi) }, `Merge: compare ${work[i]} and ${work[j]}.`));
          if (work[i] <= work[j]) merged.push(work[i++]); else merged.push(work[j++]);
        }
        while (i <= mid) merged.push(work[i++]);
        while (j <= hi) merged.push(work[j++]);
        for (let k = 0; k < merged.length; k++) work[lo + k] = merged[k];
        frames.push(barSnapshot(work, { sorted: range(lo, hi) }, `Merged range ${lo}–${hi} is now sorted.`));
      };
      msort(0, work.length - 1);
      frames.push(barSnapshot(work, { sorted: work.map((_, i) => i) }, "Sorted."));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 6. BINARY SEARCH
   * ----------------------------------------------------------------- */
  {
    id: "binary-search",
    name: "Binary Search",
    category: "Searching",
    icon: "🎯",
    tagline: "Halve the search space with every guess.",
    what:
      "Binary Search finds a target in a sorted list by repeatedly looking at the middle " +
      "element and throwing away the half that cannot contain the target. Each step halves " +
      "the remaining work, so even a list of a billion items is found in about 30 steps.",
    how: [
      "Start with the whole sorted range (low … high).",
      "Look at the middle element.",
      "If it equals the target, you are done.",
      "If the target is smaller, discard the right half; if larger, discard the left half.",
      "Repeat on the surviving half until found or the range is empty.",
    ],
    complexity: { time: "O(log n)", space: "O(1) iterative", stable: "—" },
    code: {
      lang: "JavaScript",
      source:
`function binarySearch(a, target) {
  let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;        // floor((lo+hi)/2)
    if (a[mid] === target) return mid; // found
    if (a[mid] < target) lo = mid + 1; // search right half
    else hi = mid - 1;                 // search left half
  }
  return -1;                           // not present
}`,
    },
    useCases: [
      "Looking up entries in any sorted index — databases, dictionaries, phone books.",
      "“Guess the answer” optimisation (binary search on the answer) in competitive programming.",
      "Version-control bisection (git bisect) to pinpoint the commit that introduced a bug.",
    ],
    vizType: "cells",
    build() {
      const a = randomArray(15, 99).sort((x, y) => x - y);
      // ensure uniqueness-ish & pick a target that exists
      const target = a[Math.floor(Math.random() * a.length)];
      const frames = [];
      let lo = 0, hi = a.length - 1, foundIdx = -1;
      const dimOutside = (l, h) => {
        const dim = [];
        for (let k = 0; k < a.length; k++) if (k < l || k > h) dim.push(k);
        return dim;
      };
      frames.push(cellSnapshot(a, {}, `Searching the sorted list for ${target}.`, { caption: `Target = ${target}` }));
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        frames.push(cellSnapshot(a, { active: [mid], dim: dimOutside(lo, hi) }, `Check the middle: a[${mid}] = ${a[mid]}.`, { caption: `Window ${lo}…${hi}` }));
        if (a[mid] === target) {
          foundIdx = mid;
          frames.push(cellSnapshot(a, { found: [mid], dim: dimOutside(lo, hi) }, `Found ${target} at index ${mid}! 🎉`, { caption: "Done" }));
          break;
        } else if (a[mid] < target) {
          frames.push(cellSnapshot(a, { compare: [mid], dim: dimOutside(lo, hi) }, `${a[mid]} < ${target} → discard the left half.`, { caption: `Window ${lo}…${hi}` }));
          lo = mid + 1;
        } else {
          frames.push(cellSnapshot(a, { compare: [mid], dim: dimOutside(lo, hi) }, `${a[mid]} > ${target} → discard the right half.`, { caption: `Window ${lo}…${hi}` }));
          hi = mid - 1;
        }
      }
      if (foundIdx === -1) frames.push(cellSnapshot(a, { dim: a.map((_, i) => i) }, `${target} is not in the list.`, { caption: "Not found" }));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 7. LINEAR SEARCH
   * ----------------------------------------------------------------- */
  {
    id: "linear-search",
    name: "Linear Search",
    category: "Searching",
    icon: "📃",
    tagline: "Check every item until you find it.",
    what:
      "Linear Search is the most straightforward search: look at each element in turn " +
      "until you find the target or run out of list. It needs no ordering and works on any " +
      "sequence, which is why it is the fallback when data is unsorted.",
    how: [
      "Start at the first element.",
      "Compare it to the target.",
      "If it matches, report the index.",
      "Otherwise move to the next element.",
      "If you reach the end without a match, the target is absent.",
    ],
    complexity: { time: "O(n) worst & average · O(1) best", space: "O(1)", stable: "—" },
    code: {
      lang: "JavaScript",
      source:
`function linearSearch(a, target) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] === target) return i; // found at index i
  }
  return -1;                       // not found
}`,
    },
    useCases: [
      "Small or unsorted collections where building an index isn't worth it.",
      "Finding an element in a linked list or stream where random access is impossible.",
      "The mental model behind Array.indexOf / find in most languages.",
    ],
    vizType: "cells",
    build() {
      const a = randomArray(14, 99);
      const target = a[Math.floor(Math.random() * a.length)];
      const frames = [];
      frames.push(cellSnapshot(a, {}, `Scan from the left looking for ${target}.`, { caption: `Target = ${target}` }));
      for (let i = 0; i < a.length; i++) {
        if (a[i] === target) {
          frames.push(cellSnapshot(a, { found: [i], done: a.map((_, k) => k).filter((k) => k < i) }, `a[${i}] = ${a[i]} matches! 🎉`, { caption: "Done" }));
          break;
        }
        frames.push(cellSnapshot(a, { active: [i], done: a.map((_, k) => k).filter((k) => k < i) }, `a[${i}] = ${a[i]} ≠ ${target} → keep going.`, { caption: `Checked ${i + 1}/${a.length}` }));
      }
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 8. BREADTH-FIRST SEARCH (pathfinding)
   * ----------------------------------------------------------------- */
  {
    id: "bfs",
    name: "Breadth-First Search",
    category: "Graphs & Pathfinding",
    icon: "🌊",
    tagline: "Explore in rings — guarantees the shortest unweighted path.",
    what:
      "Breadth-First Search explores a graph level by level: all neighbours one step away, " +
      "then everything two steps away, and so on. Because it reaches nodes in order of " +
      "distance, the first time it touches the goal it has found a shortest path (counting edges).",
    how: [
      "Put the start node in a FIFO queue and mark it visited.",
      "Pop the front node and look at its neighbours.",
      "Queue every unvisited neighbour, recording where you came from.",
      "Repeat — nodes leave the queue in increasing distance from the start.",
      "When the goal pops out, walk the “came-from” links back to recover the path.",
    ],
    complexity: { time: "O(V + E)", space: "O(V)", stable: "Shortest path on unweighted graphs" },
    code: {
      lang: "JavaScript",
      source:
`function bfs(grid, start, goal) {
  const queue = [start];
  const cameFrom = new Map([[key(start), null]]);
  while (queue.length) {
    const cur = queue.shift();            // FIFO → explore in rings
    if (eq(cur, goal)) break;
    for (const nb of neighbours(grid, cur)) {
      if (!cameFrom.has(key(nb))) {
        cameFrom.set(key(nb), cur);
        queue.push(nb);
      }
    }
  }
  return reconstructPath(cameFrom, goal);  // shortest in edges
}`,
    },
    useCases: [
      "Shortest-path routing on unweighted graphs — maze solving, puzzle states.",
      "“Degrees of separation” / friend-of-a-friend queries in social networks.",
      "Web crawlers and network broadcast, where you want the nearest things first.",
    ],
    vizType: "grid",
    build() {
      return buildGridSearch("bfs");
    },
  },

  /* ----------------------------------------------------------------- *
   * 9. DEPTH-FIRST SEARCH (pathfinding)
   * ----------------------------------------------------------------- */
  {
    id: "dfs",
    name: "Depth-First Search",
    category: "Graphs & Pathfinding",
    icon: "🧭",
    tagline: "Plunge down one path as far as possible, then backtrack.",
    what:
      "Depth-First Search dives as deep as it can along one route before backing up to try " +
      "alternatives. It uses a stack (often the call stack via recursion). It does not " +
      "guarantee a shortest path, but it is memory-light and great for exhaustively exploring " +
      "or detecting structure in a graph.",
    how: [
      "Push the start node on a stack and mark it visited.",
      "Pop a node and dive into its first unvisited neighbour.",
      "Keep going deeper until you hit a dead end or the goal.",
      "Backtrack to the most recent node with an unexplored neighbour.",
      "Continue until the goal is found or every node is exhausted.",
    ],
    complexity: { time: "O(V + E)", space: "O(V) (stack / recursion depth)", stable: "Not shortest-path" },
    code: {
      lang: "JavaScript",
      source:
`function dfs(grid, start, goal) {
  const stack = [start];
  const cameFrom = new Map([[key(start), null]]);
  while (stack.length) {
    const cur = stack.pop();             // LIFO → go deep first
    if (eq(cur, goal)) break;
    for (const nb of neighbours(grid, cur)) {
      if (!cameFrom.has(key(nb))) {
        cameFrom.set(key(nb), cur);
        stack.push(nb);
      }
    }
  }
  return reconstructPath(cameFrom, goal);
}`,
    },
    useCases: [
      "Topological sorting, cycle detection and finding connected components.",
      "Maze generation and exhaustive backtracking puzzles (Sudoku, N-Queens).",
      "Walking tree / file-system structures where you want to finish a branch before moving on.",
    ],
    vizType: "grid",
    build() {
      return buildGridSearch("dfs");
    },
  },

  /* ----------------------------------------------------------------- *
   * 10. DIJKSTRA (pathfinding)
   * ----------------------------------------------------------------- */
  {
    id: "dijkstra",
    name: "Dijkstra's Algorithm",
    category: "Graphs & Pathfinding",
    icon: "🗺️",
    tagline: "Cheapest path first — the heart of GPS routing.",
    what:
      "Dijkstra's Algorithm finds the cheapest path from a start node to every other node " +
      "when edges have non-negative costs. It always expands the closest-so-far node next, " +
      "settling its distance permanently. On a uniform grid it behaves like BFS, but it " +
      "generalises to weighted maps — which is why it underpins GPS navigation.",
    how: [
      "Give the start a distance of 0 and every other node ∞.",
      "Repeatedly pick the unsettled node with the smallest known distance.",
      "Relax its neighbours: if going through it is cheaper, update their distance.",
      "Mark the picked node as settled — its shortest distance is now final.",
      "Stop when the goal is settled, then trace the path back.",
    ],
    complexity: { time: "O((V + E) log V) with a heap", space: "O(V)", stable: "Optimal for non-negative weights" },
    code: {
      lang: "JavaScript",
      source:
`function dijkstra(graph, start, goal) {
  const dist = new Map([[start, 0]]);
  const pq = new MinHeap();          // keyed by distance
  pq.push(start, 0);
  const cameFrom = new Map();
  while (!pq.empty()) {
    const cur = pq.pop();            // closest unsettled node
    if (cur === goal) break;
    for (const [nb, w] of graph.edges(cur)) {
      const nd = dist.get(cur) + w;  // relax the edge
      if (nd < (dist.get(nb) ?? Infinity)) {
        dist.set(nb, nd);
        cameFrom.set(nb, cur);
        pq.push(nb, nd);
      }
    }
  }
  return reconstructPath(cameFrom, goal);
}`,
    },
    useCases: [
      "Turn-by-turn GPS and map routing (Google/Apple Maps, OpenStreetMap routers).",
      "Network routing protocols such as OSPF that compute least-cost paths.",
      "Any least-cost planning problem — flight fares, game AI movement, robotics.",
    ],
    vizType: "grid",
    build() {
      return buildGridSearch("dijkstra");
    },
  },

  /* ----------------------------------------------------------------- *
   * 11. SIEVE OF ERATOSTHENES
   * ----------------------------------------------------------------- */
  {
    id: "sieve",
    name: "Sieve of Eratosthenes",
    category: "Number Theory",
    icon: "🔢",
    tagline: "Cross out multiples to reveal the primes.",
    what:
      "Over 2000 years old, the Sieve of Eratosthenes lists every prime up to N. Start " +
      "with all numbers as “maybe prime”, then repeatedly take the next surviving number " +
      "(it must be prime) and cross out all of its multiples. What is left standing are the primes.",
    how: [
      "Write down every integer from 2 to N.",
      "Take the smallest number not yet crossed out — it is prime.",
      "Cross out every multiple of that prime.",
      "Move to the next surviving number and repeat.",
      "Once you pass √N, every remaining number is prime.",
    ],
    complexity: { time: "O(n log log n)", space: "O(n)", stable: "—" },
    code: {
      lang: "JavaScript",
      source:
`function sieve(n) {
  const isPrime = new Array(n + 1).fill(true);
  isPrime[0] = isPrime[1] = false;
  for (let p = 2; p * p <= n; p++) {
    if (isPrime[p]) {
      // every multiple of p is composite
      for (let m = p * p; m <= n; m += p) isPrime[m] = false;
    }
  }
  return [...isPrime.keys()].filter(i => isPrime[i]);
}`,
    },
    useCases: [
      "Pre-computing prime tables for cryptography and number-theory libraries.",
      "Fast factorisation and Euler's-totient computations in competitive programming.",
      "Teaching the power of “eliminate the impossible” sieving techniques.",
    ],
    vizType: "sieve",
    build() {
      const n = 60;
      const frames = [];
      const state = {}; // num -> 'unknown'|'prime'|'composite'
      for (let i = 2; i <= n; i++) state[i] = "unknown";
      const snap = (overrides, note) => {
        const s = {};
        for (let i = 2; i <= n; i++) s[i] = state[i];
        if (overrides) for (const k in overrides) s[k] = overrides[k];
        return { n, state: s, note };
      };
      frames.push(snap(null, `All numbers 2–${n} start as “maybe prime”.`));
      for (let p = 2; p <= n; p++) {
        if (state[p] === "composite") continue;
        state[p] = "prime";
        frames.push(snap({ [p]: "current" }, `${p} survived → it is prime. Cross out its multiples.`));
        if (p * p <= n) {
          for (let m = p * p; m <= n; m += p) {
            if (state[m] !== "composite") {
              state[m] = "composite";
              frames.push(snap({ [p]: "current", [m]: "mark" }, `Cross out ${m} = ${p}×${m / p}.`));
            }
          }
        }
      }
      frames.push(snap(null, "Everything still standing is prime."));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 12. EUCLIDEAN ALGORITHM (GCD)
   * ----------------------------------------------------------------- */
  {
    id: "gcd",
    name: "Euclidean Algorithm (GCD)",
    category: "Number Theory",
    icon: "➗",
    tagline: "The oldest algorithm still in daily use.",
    what:
      "The Euclidean Algorithm finds the greatest common divisor of two numbers by a beautiful " +
      "trick: gcd(a, b) = gcd(b, a mod b). Each step replaces the bigger number with the " +
      "remainder, shrinking the problem fast until one number hits zero — the other is the answer.",
    how: [
      "Take two positive integers a and b.",
      "Replace (a, b) with (b, a mod b).",
      "The numbers shrink quickly with every step.",
      "Stop when b becomes 0.",
      "The remaining value a is the greatest common divisor.",
    ],
    complexity: { time: "O(log min(a, b))", space: "O(1)", stable: "—" },
    code: {
      lang: "JavaScript",
      source:
`function gcd(a, b) {
  while (b !== 0) {
    [a, b] = [b, a % b]; // shrink: gcd(a,b) = gcd(b, a mod b)
  }
  return a;
}

// Recursive twin:
const gcdR = (a, b) => b === 0 ? a : gcdR(b, a % b);`,
    },
    useCases: [
      "Reducing fractions to lowest terms (divide numerator & denominator by the GCD).",
      "The backbone of RSA and modular-inverse computations in cryptography.",
      "Computing least-common-multiples, gear ratios, and rhythm/tempo alignment.",
    ],
    vizType: "cells",
    build() {
      let a = 48 + Math.floor(Math.random() * 600);
      let b = 18 + Math.floor(Math.random() * 400);
      if (b > a) [a, b] = [b, a];
      const A0 = a, B0 = b;
      const frames = [];
      const row = (a, b, note, foundFlag) =>
        cellSnapshot([a, b], foundFlag ? { found: [0], dim: [1] } : { active: [0], compare: [1] }, note, {
          labels: ["a", "b"],
          caption: `gcd(${A0}, ${B0})`,
        });
      frames.push(row(a, b, `Find gcd(${a}, ${b}).`));
      while (b !== 0) {
        const r = a % b;
        frames.push(cellSnapshot([a, b], { active: [0], compare: [1] }, `${a} mod ${b} = ${r}.`, { labels: ["a", "b"], caption: `gcd(${A0}, ${B0})` }));
        a = b;
        b = r;
        if (b !== 0) frames.push(row(a, b, `Replace: now find gcd(${a}, ${b}).`));
      }
      frames.push(row(a, 0, `b = 0, so the answer is ${a}. ✅`, true));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 13. FIBONACCI — DYNAMIC PROGRAMMING
   * ----------------------------------------------------------------- */
  {
    id: "fibonacci-dp",
    name: "Fibonacci (Dynamic Programming)",
    category: "Dynamic Programming",
    icon: "🐚",
    tagline: "Trade repeated work for a remembered table.",
    what:
      "The naive recursive Fibonacci recomputes the same values an exponential number of " +
      "times. Dynamic Programming fixes this by building a table from the bottom up: each " +
      "F(n) is just the sum of the two values already stored. This is the essence of DP — " +
      "solve each sub-problem once and reuse the answer.",
    how: [
      "Store the base cases F(0)=0 and F(1)=1.",
      "Walk upward from i = 2.",
      "Set F(i) = F(i−1) + F(i−2) using already-computed cells.",
      "Each value is computed exactly once.",
      "F(n) is read straight out of the table — no recomputation.",
    ],
    complexity: { time: "O(n) (vs O(φⁿ) naive)", space: "O(n), or O(1) keeping two values", stable: "—" },
    code: {
      lang: "JavaScript",
      source:
`function fib(n) {
  if (n < 2) return n;
  const dp = [0, 1];
  for (let i = 2; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2]; // reuse stored sub-answers
  }
  return dp[n];
}

// O(1) space — only the last two matter:
function fibFast(n) {
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) [a, b] = [b, a + b];
  return a;
}`,
    },
    useCases: [
      "The gateway example for dynamic programming and memoization.",
      "Fibonacci-style recurrences model population growth, phyllotaxis and the golden ratio.",
      "DP itself powers route planning, diff tools, sequence alignment and resource allocation.",
    ],
    vizType: "cells",
    build() {
      const n = 11;
      const dp = [0, 1];
      const frames = [];
      const show = (len, stateMap, note) =>
        cellSnapshot(dp.slice(0, len), stateMap, note, {
          labels: Array.from({ length: len }, (_, i) => "F" + i),
          caption: "Bottom-up table",
        });
      frames.push(show(2, { done: [0, 1] }, "Seed the table with F0 = 0 and F1 = 1."));
      for (let i = 2; i <= n; i++) {
        dp[i] = dp[i - 1] + dp[i - 2];
        frames.push(show(i + 1, { active: [i], compare: [i - 1, i - 2], done: Array.from({ length: i - 2 }, (_, k) => k) },
          `F${i} = F${i - 1} + F${i - 2} = ${dp[i - 1]} + ${dp[i - 2]} = ${dp[i]}.`));
      }
      frames.push(show(n + 1, { found: [n], done: Array.from({ length: n }, (_, k) => k) }, `F${n} = ${dp[n]}. Each cell was computed once.`));
      return { frames, meta: {} };
    },
  },

  /* ----------------------------------------------------------------- *
   * 14. NEWTON'S METHOD (numerical)
   * ----------------------------------------------------------------- */
  {
    id: "newton",
    name: "Newton's Method",
    category: "Numerical Methods",
    icon: "📈",
    tagline: "Follow the tangent line to a function's root.",
    what:
      "Newton's Method hunts for where a function crosses zero. From a guess x, it follows " +
      "the tangent line down to the axis and uses that crossing as the next, better guess. " +
      "When it works, it roughly doubles the number of correct digits every step — " +
      "blisteringly fast convergence.",
    how: [
      "Start from an initial guess x₀.",
      "Compute the function value f(x) and its slope f′(x).",
      "Slide along the tangent to where it hits zero: x ← x − f(x)/f′(x).",
      "The new x is usually much closer to the true root.",
      "Repeat until f(x) is within tolerance of zero.",
    ],
    complexity: { time: "Quadratic convergence near a root", space: "O(1)", stable: "Needs a decent start & f′≠0" },
    code: {
      lang: "JavaScript",
      source:
`function newton(f, df, x, tol = 1e-10, maxIter = 50) {
  for (let i = 0; i < maxIter; i++) {
    const fx = f(x);
    if (Math.abs(fx) < tol) return x; // close enough
    x = x - fx / df(x);               // step along the tangent
  }
  return x;
}

// Example: sqrt(S) is the root of f(x) = x² - S
const sqrt = S => newton(x => x*x - S, x => 2*x, S);`,
    },
    useCases: [
      "Computing square roots, reciprocals and other functions in math libraries & hardware.",
      "Solving nonlinear equations in physics, engineering and optimisation.",
      "Training machine-learning models (Newton / quasi-Newton optimisers like BFGS).",
    ],
    vizType: "plot",
    build() {
      // Solve x^2 - S = 0  (i.e. find sqrt(S))
      const S = 10 + Math.floor(Math.random() * 40);
      const f = (x) => x * x - S;
      const df = (x) => 2 * x;
      const root = Math.sqrt(S);
      const domain = [0, Math.max(8, Math.ceil(root) + 4)];
      let x = domain[1] - 0.5; // start high
      const frames = [];
      const meta = { fn: f, domain, label: `f(x) = x² − ${S}   (root = √${S} ≈ ${root.toFixed(3)})` };
      frames.push({ points: [{ x, label: "x₀" }], current: x, note: `Guess x₀ = ${x.toFixed(2)} for √${S}.` });
      const pts = [{ x, label: "x₀" }];
      for (let i = 1; i <= 6; i++) {
        const fx = f(x);
        if (Math.abs(fx) < 1e-9) break;
        const nx = x - fx / df(x);
        frames.push({ points: pts.slice(), current: x, tangent: { x0: x }, note: `f(${x.toFixed(3)}) = ${fx.toFixed(3)} → follow the tangent.` });
        x = nx;
        pts.push({ x, label: "x" + i });
        frames.push({ points: pts.slice(), current: x, note: `Next guess x${i} = ${x.toFixed(5)} (error ${(Math.abs(x - root)).toExponential(1)}).` });
      }
      frames.push({ points: pts.slice(), current: x, note: `Converged: √${S} ≈ ${x.toFixed(6)}. ✅` });
      return { frames, meta };
    },
  },
];

/* =========================================================================
 *  Shared grid-search builder for BFS / DFS / Dijkstra
 *  Produces frames for the "grid" visualizer over a fixed maze.
 * ========================================================================= */
function buildGridSearch(kind) {
  const COLS = 17, ROWS = 11;
  const start = { r: 5, c: 1 };
  const goal = { r: 5, c: 15 };

  // A fixed wall layout (so every visit looks intentional, not random noise).
  const wallList = [
    [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4],
    [3, 8], [4, 8], [5, 8], [6, 8], [7, 8], [8, 8], [9, 8], [2, 8],
    [2, 12], [3, 12], [4, 12], [5, 12], [6, 12], [7, 12],
    [8, 6], [8, 10], [1, 10], [0, 10],
  ];
  const walls = new Set(wallList.map(([r, c]) => r * COLS + c));
  const idx = (r, c) => r * COLS + c;
  const inB = (r, c) => r >= 0 && r < ROWS && c >= 0 && c < COLS;

  const baseState = () => {
    const s = new Array(COLS * ROWS).fill("empty");
    for (const w of walls) s[w] = "wall";
    s[idx(start.r, start.c)] = "start";
    s[idx(goal.r, goal.c)] = "end";
    return s;
  };

  const frames = [];
  const visited = new Set([idx(start.r, start.c)]);
  const cameFrom = new Map([[idx(start.r, start.c), null]]);
  const neighbours = (r, c) =>
    [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([nr, nc]) => inB(nr, nc) && !walls.has(idx(nr, nc)));

  const snap = (note, extra) => {
    const s = baseState();
    for (const v of visited) if (s[v] === "empty") s[v] = "visited";
    if (extra && extra.frontier) for (const f of extra.frontier) if (s[f] === "empty" || s[f] === "visited") s[f] = "frontier";
    if (extra && extra.current != null && s[extra.current] !== "start" && s[extra.current] !== "end") s[extra.current] = "current";
    if (extra && extra.path) for (const p of extra.path) if (s[p] !== "start" && s[p] !== "end") s[p] = "path";
    return { cols: COLS, rows: ROWS, state: s, note };
  };

  frames.push(snap(`Start (green) wants to reach the goal (red). Grey cells are walls.`, {}));

  // container behaves as queue (BFS), stack (DFS) or priority queue (Dijkstra, uniform cost == BFS order here)
  const container = [idx(start.r, start.c)];
  let found = false;

  while (container.length && !found) {
    let curId;
    if (kind === "dfs") curId = container.pop();
    else curId = container.shift(); // BFS & Dijkstra (uniform weights → distance == BFS layer)

    const cr = Math.floor(curId / COLS), cc = curId % COLS;
    frames.push(snap(`Expand cell (row ${cr}, col ${cc}).`, { current: curId, frontier: container.slice() }));

    if (curId === idx(goal.r, goal.c)) { found = true; break; }

    const nbs = neighbours(cr, cc);
    if (kind === "dfs") nbs.reverse(); // makes the deep-dive visually clearer
    for (const [nr, nc] of nbs) {
      const nId = idx(nr, nc);
      if (!cameFrom.has(nId)) {
        cameFrom.set(nId, curId);
        visited.add(nId);
        container.push(nId);
      }
    }
  }

  // reconstruct path
  const path = [];
  if (cameFrom.has(idx(goal.r, goal.c))) {
    let cur = idx(goal.r, goal.c);
    while (cur != null) { path.push(cur); cur = cameFrom.get(cur); }
    path.reverse();
  }

  const label =
    kind === "bfs" ? "BFS reached the goal in fewest steps — shortest path highlighted." :
    kind === "dfs" ? "DFS found a path by diving deep (not necessarily the shortest)." :
    "Dijkstra settled the goal at least cost — optimal path highlighted.";
  frames.push(snap(label, { path }));
  return { frames, meta: {} };
}

// Expose for app.js
window.ALGORITHMS = ALGORITHMS;
