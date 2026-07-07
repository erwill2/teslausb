const fs = require('fs');
const path = require('path');

// Read the code
const code = fs.readFileSync(path.join(__dirname, '../teslausb-www/html/contextmenu.js'), 'utf8');

describe('ContextMenu', () => {
  let anchor;
  let holder;

  beforeAll(() => {
     // Execute code in JSDOM context.
     // We can just eval it. If it uses 'class ContextMenu', it's block-scoped, so we assign it to global object.
     const scriptContent = code + '\nwindow.ContextMenu = ContextMenu;\nwindow.ContextMenuItem = ContextMenuItem;';
     const script = document.createElement('script');
     script.textContent = scriptContent;
     document.body.appendChild(script);
  });

  beforeEach(() => {
    // We only reset the parts we use so we don't destroy the script we injected
    anchor = document.createElement('div');
    document.body.appendChild(anchor);

    // We mock console.log to prevent spam
    jest.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    if(anchor.parentNode) {
       anchor.parentNode.removeChild(anchor);
    }
    jest.restoreAllMocks();
  });

  test('should fail to initialize if .cm-holder is missing', () => {
    const cm = new window.ContextMenu(anchor, []);
    expect(cm.contextmenuholder).toBeNull();
    expect(console.log).toHaveBeenCalledWith('context menu not found');
  });

  test('should initialize correctly with .cm-holder and items', () => {
    holder = document.createElement('div');
    holder.classList.add('cm-holder');
    anchor.appendChild(holder);

    const items = [
      new window.ContextMenuItem('Item 1', jest.fn(), 'data1'),
      new window.ContextMenuItem('Item 2', null, 'data2')
    ];

    const cm = new window.ContextMenu(anchor, items);

    expect(cm.contextmenuholder).toBe(holder);
    expect(holder.innerHTML).toContain('<div class="cm-menu">');

    expect(cm.contextmenupanel.children.length).toBe(2);
    expect(cm.contextmenupanel.children[0].innerText).toBe('Item 1');
    expect(cm.contextmenupanel.children[1].innerText).toBe('Item 2');
  });

  describe('interaction', () => {
    let cm;
    let items;
    let item1Callback;

    beforeEach(() => {
      holder = document.createElement('div');
      holder.classList.add('cm-holder');
      anchor.appendChild(holder);

      item1Callback = jest.fn();
      items = [
        new window.ContextMenuItem('Item 1', item1Callback, 'data1'),
      ];

      cm = new window.ContextMenu(anchor, items);
    });

    test('show() positions and displays the menu', () => {
      // Mock clientHeight
      Object.defineProperty(cm.contextmenuholder, 'clientHeight', { value: 100, configurable: true });
      Object.defineProperty(cm.contextmenupanel, 'clientHeight', { value: 50, configurable: true });

      cm.show(10, 20);

      expect(cm.contextmenupanel.style.left).toBe('10px');
      expect(cm.contextmenupanel.style.top).toBe('20px');
      expect(cm.contextmenuholder.style.visibility).toBe('visible');
    });

    test('show() bounds y to maxY', () => {
      Object.defineProperty(cm.contextmenuholder, 'clientHeight', { value: 100, configurable: true });
      Object.defineProperty(cm.contextmenupanel, 'clientHeight', { value: 50, configurable: true });

      cm.show(10, 100); // 100 > maxY (50)

      expect(cm.contextmenupanel.style.top).toBe('50px');
    });

    test('hide() conceals the menu', () => {
      cm.show(0, 0);
      cm.hide();
      expect(cm.contextmenuholder.style.visibility).toBe('hidden');
    });

    test('clicking an item calls its callback and hides menu', () => {
      cm.show(0, 0);

      const itemElement = cm.contextmenupanel.children[0];
      itemElement.onclick();

      expect(item1Callback).toHaveBeenCalledWith('data1');
      expect(cm.contextmenuholder.style.visibility).toBe('hidden');
    });

    test('Escape key hides menu', () => {
      cm.show(0, 0);
      cm.contextmenupanel.onkeydown({ key: 'Escape' });
      expect(cm.contextmenuholder.style.visibility).toBe('hidden');
    });

    test('clicking the holder hides menu', () => {
      cm.show(0, 0);
      cm.contextmenuholder.onmousedown({ target: holder });
      expect(cm.contextmenuholder.style.visibility).toBe('hidden');
    });
  });
});
