const Store = require('electron-store').default || require('electron-store')

const store = new Store({
  name: 'echo',
  defaults: {
    history: [],
    settings: { autoSync: true, autoCopy: true }
  }
})

module.exports = store
