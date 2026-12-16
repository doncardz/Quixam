export const SAMPLE_DECK = {
  title: 'OOP & Data Structures (Sample Quest)',
  hasAnswerKey: true,
  questions: [
    {
      id: 1,
      number: 1,
      question:
        'Which Object-Oriented Programming principle bundles data and the methods that operate on that data into a single unit while restricting direct access to internal state?',
      options: [
        { letter: 'A', text: 'Polymorphism' },
        { letter: 'B', text: 'Encapsulation' },
        { letter: 'C', text: 'Inheritance' },
        { letter: 'D', text: 'Abstraction' },
      ],
      correctAnswer: 'B',
      hint: 'Think of a protective capsule that hides private fields behind public getters and setters.',
      explanation:
        'Encapsulation groups state and behavior together inside a class and protects internal fields via access modifiers.',
    },
    {
      id: 2,
      number: 2,
      question:
        'What is the average-case time complexity of looking up a value by key in a well-distributed Hash Table?',
      options: [
        { letter: 'A', text: 'O(1)' },
        { letter: 'B', text: 'O(log n)' },
        { letter: 'C', text: 'O(n)' },
        { letter: 'D', text: 'O(n log n)' },
      ],
      correctAnswer: 'A',
      hint: 'A hash function computes the bucket index directly from the key without scanning every element.',
      explanation:
        'With a good hash function and low load factor, hash table lookups jump straight to the target bucket in constant time O(1).',
    },
    {
      id: 3,
      number: 3,
      question:
        'Which data structure follows the Last-In, First-Out (LIFO) ordering and is used by runtimes to manage function call frames?',
      options: [
        { letter: 'A', text: 'Queue' },
        { letter: 'B', text: 'Linked List' },
        { letter: 'C', text: 'Stack' },
        { letter: 'D', text: 'Binary Heap' },
      ],
      correctAnswer: 'C',
      hint: 'Picture a pile of plates: the last plate placed on top is always the first one you remove.',
      explanation:
        'A Stack pushes and pops from the top (LIFO), making it ideal for the call stack, undo history, and depth-first traversal.',
    },
    {
      id: 4,
      number: 4,
      question:
        'In a Binary Search Tree (BST), which traversal visits all nodes in strictly non-decreasing (sorted) order?',
      options: [
        { letter: 'A', text: 'Pre-order (Root, Left, Right)' },
        { letter: 'B', text: 'Post-order (Left, Right, Root)' },
        { letter: 'C', text: 'Level-order (Breadth-First)' },
        { letter: 'D', text: 'In-order (Left, Root, Right)' },
      ],
      correctAnswer: 'D',
      hint: 'Because smaller keys live on the left subtree and larger keys live on the right, visiting the left branch before the root naturally sorts them.',
      explanation:
        'In-order traversal visits Left → Root → Right, which outputs every key in a valid BST in ascending order.',
    },
    {
      id: 5,
      number: 5,
      question:
        'In OOP, what allows a subclass to provide a specific implementation of a method that is already defined in its superclass?',
      options: [
        { letter: 'A', text: 'Method Overriding' },
        { letter: 'B', text: 'Method Overloading' },
        { letter: 'C', text: 'Constructor Chaining' },
        { letter: 'D', text: 'Object Composition' },
      ],
      correctAnswer: 'A',
      hint: 'This enables runtime polymorphism using the exact same method signature across parent and child classes.',
      explanation:
        'Method Overriding replaces an inherited superclass method with a subclass-specific implementation using the same signature.',
    },
  ],
};
