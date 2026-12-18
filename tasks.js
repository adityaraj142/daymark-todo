// The data model runs in both the browser and Node's built-in test runner.
const Daymark = (() => {
  const categories = ['', 'Personal', 'Work', 'Study', 'Home', 'Health'];

  function dateKey(date = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  }

  function offsetDate(days, now = new Date()) {
    return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12));
  }

  function dueLabel(key, now = new Date()) {
    if (!key) return '';
    if (key === dateKey(now)) return 'Today';
    if (key === offsetDate(1, now)) return 'Tomorrow';
    if (key === offsetDate(-1, now)) return 'Yesterday';
    const date = new Date(key + 'T12:00:00');
    const options = { day: 'numeric', month: 'short' };
    if (date.getFullYear() !== now.getFullYear()) options.year = 'numeric';
    return date.toLocaleDateString('en-GB', options);
  }

  function examples() {
    const rows = [
      ['Review the portfolio design', 'Work', 0, false],
      ['Pick up groceries', 'Home', 0, false],
      ['Practise JavaScript for 30 minutes', 'Study', 1, false],
      ['Go for an evening walk', 'Health', 1, false],
      ['Plan the week ahead', 'Personal', 0, true]
    ];
    return rows.map(([title, category, day, done], i) => ({
      id: 'demo-' + i, title, category, due: offsetDate(day), done, example: true
    }));
  }

  function normalize(title, category, due) {
    if (typeof title !== 'string' || !title.trim() || title.length > 160)
      throw new Error('Enter a task between 1 and 160 characters.');
    if (!categories.includes(category)) throw new Error('Choose a valid category.');
    if (typeof due !== 'string' || (due && (!/^\d{4}-\d{2}-\d{2}$/.test(due)
        || due < '1900-01-01' || dateKey(new Date(due + 'T12:00:00')) !== due)))
      throw new Error('Choose a valid due date.');
    return { title: title.trim(), category, due };
  }

  function read(raw) {
    if (raw === null) return examples();
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) throw new Error('Invalid task list.');
    const ids = new Set();
    return data.map(task => {
      const { id, title, category, due, done, example } = task;
      if (typeof id !== 'string' || !id || ids.has(id) || typeof done !== 'boolean')
        throw new Error('Invalid task data.');
      ids.add(id);
      return { id, ...normalize(title, category, due), done, example: example === true };
    });
  }

  function select(tasks, filter, term, order) {
    const query = term.trim().toLowerCase();
    const matches = tasks.filter(t =>
      (filter === 'all' || t.done === (filter === 'completed')) &&
      (t.title + ' ' + t.category).toLowerCase().includes(query)
    );
    // Tasks are stored newest first. Stable sorting means equal keys keep that order.
    if (order === 'date') matches.sort((a,b) => (a.due || 'z').localeCompare(b.due || 'z'));
    if (order === 'az') matches.sort((a,b) => a.title.localeCompare(b.title));
    if (order === 'default') matches.sort((a,b) => Number(a.done) - Number(b.done));
    return matches;
  }

  function counts(tasks) {
    const all = tasks.length;
    const completed = tasks.filter(t => t.done).length;
    return { all, completed, active: all - completed, percent: all ? Math.round(completed / all * 100) : 0 };
  }

  return { categories, dateKey, offsetDate, dueLabel, normalize, read, select, counts };
})();

if (typeof module !== 'undefined') module.exports = Daymark;
