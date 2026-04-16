const form = document.querySelector('#searchForm')
const wordInput = document.querySelector('#wordInput')
const results = document.querySelector('#results')
const errorDiv = document.querySelector('#error')
const loading = document.querySelector('#loading')
const favoritesList = document.querySelector('#favoritesList')

let favorites = JSON.parse(localStorage.getItem('wordly-favorites')) || []

form.addEventListener('submit', handleSearch)
results.addEventListener('click', handleResultClick)
favoritesList.addEventListener('click', handleFavoriteClick)
renderFavorites()

async function handleSearch(e) {
  e.preventDefault()
  const word = wordInput.value.trim().toLowerCase()
  if (!word) return showError('Please enter a word')
  
  clearUI()
  loading.hidden = false

  try {
    const res = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`)
    if (!res.ok) throw new Error(res.status === 404? 'Word not found. Check spelling.' : 'API error. Try again.')
    const data = await res.json()
    if (!data.length) throw new Error('No data returned')
    displayWord(data[0])
  } catch (err) {
    showError(err.name === 'TypeError'? 'Network error. Check connection.' : err.message)
  } finally {
    loading.hidden = true
  }
}

function displayWord(wordData) {
  const { word, phonetic, phonetics = [], meanings = [] } = wordData
  const audioUrl = phonetics.find(p => p.audio)?.audio
  const isSaved = favorites.includes(word)
  const phoneticText = phonetic || phonetics.find(p => p.text)?.text || ''
  
  const definitionsHTML = meanings.length? meanings.map(meaning => `
    <div class="definition">
      <p class="part-of-speech">${meaning.partOfSpeech || 'unknown'}</p>
      ${meaning.definitions?.slice(0, 2).map(def => `
        <p>${def.definition || 'No definition available'}</p>
        ${def.example? `<p><em>"${def.example}"</em></p>` : ''}
        ${def.synonyms?.length? `
          <div class="synonyms"><strong>Synonyms:</strong>
            ${def.synonyms.slice(0, 5).map(s => `<span class="synonym-tag">${s}</span>`).join('')}
          </div>` : ''}
      `).join('')}
    </div>`).join('') : '<p>No definitions found.</p>'

  results.innerHTML = `
    <article class="word-card">
      <div class="word-header">
        <div><h2>${word}</h2>${phoneticText? `<span class="phonetic">${phoneticText}</span>` : ''}</div>
        <div>
          ${audioUrl? `<button class="audio-btn" data-audio="${audioUrl}" aria-label="Play pronunciation">🔊 Play</button>` : ''}
          <button class="save-btn ${isSaved? 'saved' : ''}" data-word="${word}">${isSaved? '★ Saved' : '☆ Save'}</button>
        </div>
      </div>${definitionsHTML}
    </article>`
}

function handleResultClick(e) {
  if (e.target.matches('.audio-btn')) {
    new Audio(e.target.dataset.audio).play().catch(() => showError('Audio playback failed'))
  }
  if (e.target.matches('.save-btn')) {
    toggleFavorite(e.target.dataset.word)
    e.target.classList.toggle('saved')
    e.target.textContent = e.target.classList.contains('saved')? '★ Saved' : '☆ Save'
  }
}

function handleFavoriteClick(e) {
  if (e.target.matches('li')) {
    wordInput.value = e.target.textContent
    form.requestSubmit()
  }
}

function toggleFavorite(word) {
  favorites = favorites.includes(word)? favorites.filter(w => w!== word) : [...favorites, word]
  localStorage.setItem('wordly-favorites', JSON.stringify(favorites))
  renderFavorites()
}

function renderFavorites() {
  favoritesList.innerHTML = favorites.length? favorites.map(w => `<li>${w}</li>`).join('') : '<li><em>No saved words yet</em></li>'
}

function clearUI() { results.innerHTML = ''; errorDiv.textContent = '' }
function showError(msg) { errorDiv.textContent = msg } 