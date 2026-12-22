import { box, cmp, layers } from '../figs.js';
import { codeBlock, table } from '../core.js';

export default {
  solid: {
    why: `Software is rarely hard to write once. It is hard to <b>change</b>. SOLID is five habits that keep a change in one place: small responsibilities, open extension points, honest subclasses, narrow interfaces, and dependencies that point at ideas rather than details.`,
    fig: box({ rh: 92, n: { a: '0,0|OrderService|business rule|acc', i: '1.3,0|OrderStore|«interface»|info', p: '0.8,1|PostgresStore|detail|good', m: '1.8,1|InMemoryStore|for tests|good', b: '2.7,0|main()|wires it together|warn' }, e: ['a>i|depends on|flow', 'p>i|implements|dash', 'm>i|implements|dash', 'b>i|injects|dash'] }),
    cap: 'Dependency inversion: both sides depend on the interface in the middle.',
    walk: [['a i a>i', 'The business rule knows an <b>interface it owns</b>, not a database. This is the D.'], ['p m p>i m>i', 'Details implement the interface. The arrow now points <b>towards</b> the rule: the dependency is inverted.'], ['m', 'A test passes in the in-memory version. It must behave the same way, which is the L.'], ['b b>i', 'One place chooses the concrete classes. Adding MySQL means a new class and one changed line here: the O.']],
    how: [['S: one reason to change', `Ask <b>who</b> would request a change. A <code>Report</code> class that calculates totals, formats HTML and sends email answers to accountants, designers and operations. Split it, so that a formatting tweak cannot break the totals.`], ['O and L: extend safely', `<p><b>Open/closed</b>: add behaviour with new code rather than editing tested code, usually through polymorphism.</p><p><b>Liskov substitution</b>: a subtype must honour the promises of its parent. It may accept more and return less variety, but not the reverse. A <code>Square</code> that changes its height when you set its width breaks code written for <code>Rectangle</code>.</p>`], ['I: narrow interfaces', `A <code>Machine</code> interface with print, scan and fax forces a simple printer to throw "not supported". Split it into <code>Printer</code> and <code>Scanner</code>. Callers should see only what they use.`], ['D in code', codeBlock(`class OrderService:
    def __init__(self, store: OrderStore):   # injected
        self.store = store
    def place(self, order):
        if not order.items: raise ValueError("empty order")
        self.store.save(order)

OrderService(PostgresStore(url))   # production
OrderService(InMemoryStore())      # test`, 'python')]],
    ex: { q: 'A <code>Bird</code> class has <code>fly()</code>. <code>Penguin</code> extends it and throws an error. What is wrong, and how do you fix it?', s: ['Code that loops over birds calling <code>fly()</code> now crashes for some of them.', 'That is a <b>Liskov</b> violation: a Penguin cannot stand in for a Bird.', 'A check such as <code>if isinstance(b, Penguin)</code> would also break <b>open/closed</b>, since each new flightless bird means another edit.', 'Fix the model: not all birds fly. Give Bird only <code>eat()</code>, and create a <code>Flyer</code> interface with <code>fly()</code>.', 'Sparrow implements both and Penguin only Bird. The loop takes a list of <code>Flyer</code>, so the compiler rules out the mistake.'] },
    pit: [['Creating an interface for every class.', 'Add one when there is a second implementation or a real boundary such as a database. Otherwise it is only clutter.'], ['Reading single responsibility as "one method per class".', 'It means one <b>reason to change</b>. Methods that change together belong together.'], ['Confusing dependency injection with dependency inversion.', 'Injection is passing dependencies in. Inversion is about who owns the abstraction. You can inject a concrete class and invert nothing.']],
    ask: [['Which principle does a long switch on type violate?', 'Open/closed. Replace it with polymorphism or a lookup table of strategies.'], ['State Liskov in terms of conditions.', 'A subtype may not strengthen preconditions or weaken postconditions, and must preserve the invariants of its parent.'], ['Can you follow SOLID too strictly?', 'Yes. Extra layers cost reading time. Apply it where change actually happens, and keep the rest simple.']],
  },
  'clean-code': {
    why: `Code is read far more often than it is written, frequently by you, six months later, having forgotten everything. Clean code lowers the cost of that reading: names that explain, functions that do one thing, and one place for each fact.`,
    fig: cmp(['Before', 'bad', ['<code>def p(d, t):</code>', '<code>if t == 1: return d * 0.9</code>', '<code>if t == 2: return d * 0.8</code>', 'What is t? Why 0.9? Who else has these numbers?']], ['After', 'good', ['<code>DISCOUNT = {"member": 0.10, "staff": 0.20}</code>', '<code>def discounted(price, customer):</code>', '<code>return price * (1 - DISCOUNT[customer])</code>', 'Reads like the rule it implements']]),
    walk: [['0', 'It works, but every reader has to decode it. Magic numbers and one-letter names hide the intent.'], ['1', 'Same behaviour. The names carry the meaning and each number lives in <b>one place</b>.'], ['0 1', 'Adding a student discount: before, another branch and another guess. After, one entry in a table.']],
    how: [['DRY is about knowledge', `Do not repeat a <b>fact</b>, such as a tax rate or a validation rule. Two pieces of code that merely look alike may change for different reasons. Merging them creates a shared function full of flags. A good guide is the <b>rule of three</b>: tolerate a second copy, extract on the third.`], ['KISS and YAGNI', `<b>Keep it simple</b>: prefer the plainest thing that works. <b>You aren't gonna need it</b>: do not build for imagined futures. Unused flexibility must still be read, tested and maintained, and the guess is usually wrong.`], ['Functions that read well', codeBlock(`# nested: hold every condition in your head
def ship(order):
    if order.paid:
        if order.items:
            if not order.cancelled:
                dispatch(order)

# guard clauses: deal with the odd cases, then forget them
def ship(order):
    if not order.paid or order.cancelled: return
    if not order.items: return
    dispatch(order)`, 'python')], ['Coupling and cohesion', `<b>Cohesion</b>: things in one module belong together. <b>Coupling</b>: how much one module knows about another. Aim for high cohesion and low coupling. The Law of Demeter is a quick check: <code>order.customer.address.city</code> means you know three classes too many.`]],
    ex: { q: 'Improve: <code># check if user can vote</code><br><code>if u.a &gt;= 18 and u.c == "IN" and not u.b:</code>', s: ['The comment exists because the code cannot explain itself.', 'Rename the fields: <code>u.a</code> is age, <code>u.c</code> is country and <code>u.b</code> is banned.', 'Name the constant: <code>VOTING_AGE = 18</code>.', 'Name the condition with a function: <code>def can_vote(user)</code>.', 'The caller becomes <code>if can_vote(user):</code>. The comment is no longer needed, and the rule can be tested on its own.'] },
    pit: [['Comments that repeat the code: <code>i += 1  # add one</code>.', 'Comment on <b>why</b>: a business reason, a workaround, a surprising constraint.'], ['Boolean parameters: <code>render(page, True, False)</code>.', 'Nobody can read that call. Use named arguments or two functions.'], ['A big rewrite to clean things up.', 'Refactor in small steps with tests passing after each, and leave each file a little better than you found it.']],
    ask: [['What is refactoring?', 'Changing the structure of code without changing its behaviour. Tests are what let you claim that.'], ['Name four code smells.', 'Long method, long parameter list, duplicated logic, and feature envy (a method using another object\'s data more than its own).'], ['Is shorter code always cleaner?', 'No. A dense one-liner can take longer to understand than five clear lines. Optimise for reading.']],
  },
  patterns: {
    why: `Design patterns are names for solutions that keep being rediscovered. Their greatest value is vocabulary: "use a strategy here" replaces ten minutes of drawing. Learn the <b>problem</b> each one solves, and the diagram will follow.`,
    fig: box({ rh: 92, n: { s: '0,0.5|Order|subject: notify()|acc', a: '1.6,-0.1|Email|update()|good', b: '1.6,0.5|Inventory|update()|good', c: '1.6,1.1|Analytics|update()|good', n: '3,0.5|SMS|subscribes later|ghost' }, e: ['s>a|paid|flow', 's>b|paid|flow', 's>c|paid|flow'] }),
    cap: 'Observer: one event, any number of listeners.',
    walk: [['s', 'The subject keeps a list of listeners and knows only that each has <code>update()</code>.'], ['s a b c s>a s>b s>c', 'When an order is paid it loops over the list. It has no idea what each listener does.'], ['n', 'A new listener subscribes itself. <b>Order does not change</b>. That is the payoff.']],
    how: [['Three families', table(['Family', 'Question', 'Examples'], [['Creational', 'how are objects made?', 'Factory, Builder, Singleton, Prototype'], ['Structural', 'how do they fit together?', 'Adapter, Decorator, Facade, Proxy, Composite'], ['Behavioural', 'how do they cooperate?', 'Strategy, Observer, Command, State, Iterator']])], ['Strategy in practice', codeBlock(`def by_price(p): return p.price
def by_rating(p): return -p.rating

def show(products, order=by_price):   # behaviour passed in
    return sorted(products, key=order)

show(items, by_rating)`, 'python') + '<p>In languages with first-class functions, a strategy is often just a function. The pattern is the idea, not the class diagram.</p>'], ['Pairs people confuse', `<p><b>Adapter</b> changes an interface; <b>Decorator</b> keeps it and adds behaviour; <b>Proxy</b> keeps it and controls access; <b>Facade</b> hides many interfaces behind a simple one.</p><p><b>Strategy</b> is chosen by the caller. <b>State</b> changes by itself as the object moves between states.</p>`], ['The trouble with Singleton', `It guarantees one instance, but it is also a global variable: hidden dependencies, tests that affect each other, and tricky thread-safe creation. Usually it is better to create one object at start-up and pass it in.`]],
    ex: { q: 'A coffee shop sells drinks with any mix of milk, sugar and cream, each adding to the price. Design it.', s: ['Subclasses for each combination: 3 extras give 2³ = 8 classes per drink. That explodes.', 'Better: each extra <b>wraps</b> a drink and is itself a drink. This is Decorator.', '<code>class Milk: cost() = self.drink.cost() + 10</code>', 'Usage: <code>Sugar(Milk(Espresso()))</code>. With espresso 100, milk 10 and sugar 5, the cost is 100 + 10 + 5 = <b>115</b>.', 'Three extras need only three classes, and new ones combine freely. Java\'s input streams work this way.'] },
    pit: [['Starting from a pattern and hunting for a place to use it.', 'Start from the pain: duplication, long conditionals, hard tests. Then see whether a pattern relieves it.'], ['Observer listeners that never unsubscribe.', 'The subject keeps them alive, a classic memory leak. Remove them on clean-up.'], ['A factory for a class with one simple constructor.', 'Just call the constructor. A factory earns its place when creation varies or is complicated.']],
    ask: [['Factory Method or Abstract Factory?', 'Factory Method creates one product and lets subclasses choose the class. Abstract Factory creates a matching <b>family</b> of products, such as a dark-theme button and menu.'], ['When do you use Builder?', 'When an object has many optional parameters or must be assembled in steps. It replaces unreadable constructors and can validate at the end.'], ['How do you implement undo?', 'Command: each action is an object with execute and undo, kept on a stack.']],
  },
};
void layers;
