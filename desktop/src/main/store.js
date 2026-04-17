const Store = require('electron-store')

const store = new Store({
  name: 'echo',
  defaults: {
    history: [],
    settings: { autoSync: true, autoCopy: true },
    locale: null
  }
})

module.exports = store
