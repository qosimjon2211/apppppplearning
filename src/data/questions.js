const bank = {
  HTML: [
    [
      "Which element holds the main navigation links?|<nav>|<menu-bar>|<links>|<nav> is the semantic navigation landmark.",
      "Which attribute gives an image its text alternative?|alt|title|src|Screen readers announce alt text.",
    ],
    [
      "Which input type gives built-in email validation?|email|text|mail|type=email checks the address format.",
      "What does a label's for attribute match?|The input's id|The input's name|The form's id|Matching the id links label and control.",
    ],
    [
      "What does defer do on an external script?|Runs it after parsing, in order|Runs it immediately|Never blocks CSS or runs it|Deferred scripts keep document order.",
      "Which element is a native modal dialog?|<dialog>|<modal>|<popup>|Call showModal() on a <dialog>.",
    ],
  ],
  CSS: [
    [
      "Which property changes text color?|color|font-color|text-style|color sets the foreground color.",
      "Which is the space inside an element's border?|padding|margin|outline|Padding sits between content and border.",
    ],
    [
      "Which flexbox property aligns on the main axis?|justify-content|align-items|align-self|align-items works on the cross axis.",
      "What does box-sizing: border-box include in width?|Padding and border|Margin only|Content only|Margin is always outside width.",
    ],
    [
      "Which selector has zero specificity?|:where(.a)|:is(.a)|:not(.a)|:where() always counts as zero.",
      "What creates a new stacking context?|opacity below 1|display: block|color: red|Opacity under 1 isolates z-ordering.",
    ],
  ],
  JavaScript: [
    [
      "Which keyword declares a binding that cannot be reassigned?|const|let|var|const objects can still be mutated.",
      "What does === compare?|Value and type|Value after coercion|Only type|Strict equality does not coerce.",
    ],
    [
      "What does map() return?|A new array|The same array|A single value|map leaves the original untouched.",
      "What is typeof null?|object|null|undefined|A long-standing language quirk.",
    ],
    [
      "Which runs first after synchronous code?|A resolved promise callback|setTimeout 0|setInterval 0|Microtasks run before timer tasks.",
      "What is a closure?|A function retaining its outer scope|A sealed object|A finished loop|It can read outer variables later.",
    ],
  ],
  React: [
    [
      "What passes data from parent to child?|Props|State setters only|Refs only|Props flow downward.",
      "Which hook adds local state?|useState|useMemo|useRef|useState returns a value and a setter.",
    ],
    [
      "Why do list items need keys?|To identify items between renders|To style them|To sort them|Stable keys preserve identity.",
      "When does an effect with [] run?|After mount|Before every render|On every state change|Strict Mode repeats it once in development.",
    ],
    [
      "What does useMemo cache?|A computed value|A DOM node|A component's state|useCallback caches a function.",
      "What does updating a ref's current do?|No re-render|Immediate re-render|Remounts|Refs are mutable and not reactive.",
    ],
  ],
  TypeScript: [
    [
      "Which type represents a value that can be anything without type checking?|any|unknown|never|any opts out of type checking; unknown requires narrowing.",
      "How do you mark an object property as optional?|Using ? after the name|Using ! after the name|Using * before the name|Optional properties may be undefined.",
    ],
    [
      "What is the difference between unknown and any?|unknown must be narrowed before use|unknown is only for numbers|any is safer than unknown|unknown forces type guards before accessing properties.",
      "Which utility type makes all properties of T optional?|Partial<T>|Required<T>|Readonly<T>|Partial<T> wraps every property with ?.",
    ],
    [
      "What does the never return type indicate?|A function that never returns normally|A function returning null|An async void function|Functions that always throw or loop forever return never.",
      "What does `as const` do to an object or array literal?|Makes all properties deeply readonly literals|Converts it to JSON|Allows runtime mutation|Const assertions narrow values to literal types.",
    ],
  ],
  "General Knowledge": [
    [
      "What does HTTP status code 404 mean?|Not Found|Unauthorized|Internal Server Error|404 indicates the requested resource could not be found.",
      "Which Git command creates and switches to a new branch in one step?|git checkout -b|git branch -d|git merge|git checkout -b (or git switch -c) creates and checks out the branch.",
    ],
    [
      "Which protocol encrypts web traffic between browser and server?|HTTPS|FTP|HTTP|HTTPS wraps HTTP over TLS/SSL encryption.",
      "What is the time complexity of binary search on a sorted array?|O(log n)|O(n)|O(n^2)|Binary search halves the search space each step.",
    ],
    [
      "Which HTTP method is idempotent and replaces a target resource?|PUT|POST|CONNECT|Repeating a PUT request produces the same server state.",
      "What does DNS primarily translate?|Domain names to IP addresses|HTML to DOM nodes|SQL to JSON|DNS resolves human-readable hostnames to IP addresses.",
    ],
  ],
};

export const topics = Object.keys(bank);

export const questions = topics.flatMap((topic) =>
  bank[topic].flatMap((list, level) =>
    list.map((row, i) => {
      const [text, answer, a, b, why] = row.split("|");
      return {
        id: `${topic}-${level}-${i}`,
        topic,
        level,
        text,
        answer,
        options: [answer, a, b],
        why,
      };
    })
  )
);

export const defaultQuestions = questions;

/** Extract unique sorted topic names from a question array. */
export function getTopics(list) {
  const seen = new Set();
  for (const q of list) {
    if (q?.topic) seen.add(q.topic);
  }
  return Array.from(seen);
}
