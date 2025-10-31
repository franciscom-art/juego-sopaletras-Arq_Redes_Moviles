// --- Configuración Inicial del Juego ---
const GRID_SIZE = 10;
const WORDS_TO_FIND = ["GPRS", "SGSN", "GGSN", "HLR", "MSC", "PSTN"]; // Palabras clave de arquitecturas móviles
const MAX_PLACEMENT_ATTEMPTS = 50;

// Referencias a elementos del DOM
const gridElement = document.getElementById('wordsearch-grid');
const wordListElement = document.getElementById('word-list');
const restartButton = document.getElementById('restart-btn');
const messageArea = document.getElementById('message-area');

// Variables de Estado del Juego
let gameGrid = []; // La matriz de letras del juego
let foundWords = new Set(); // Conjunto para almacenar las palabras ya encontradas
let isDrawing = false; // Indica si el usuario está seleccionando (presionando mouse o tocando)
let startCell = null; // Celda donde comenzó la selección
let endCell = null; // Última celda sobre la que pasó la selección


// --- Lógica de Generación de la Sopa de Letras ---

/**
 * Genera una letra aleatoria mayúscula.
 * @returns {string} Una letra (A-Z).
 */
function generateRandomLetter() {
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    return alphabet.charAt(Math.floor(Math.random() * alphabet.length));
}

/**
 * Inicializa la cuadrícula del juego con celdas vacías.
 */
function initializeGrid() {
    gameGrid = Array(GRID_SIZE).fill(0).map(() => Array(GRID_SIZE).fill(''));
}

/**
 * Intenta colocar una palabra en la cuadrícula en una dirección aleatoria.
 * @param {string} word Palabra a colocar.
 * @param {Array<Array<string>>} grid Cuadrícula actual.
 * @returns {boolean} True si la palabra fue colocada, False si falló después de los intentos.
 */
function placeWord(word, grid) {
    const wordLength = word.length;
    // Direcciones permitidas: Horizontal (D), Vertical (D), Diagonal (DR, DL)
    const directions = [
        { dr: 0, dc: 1 },  // Horizontal Derecha
        { dr: 1, dc: 0 },  // Vertical Abajo
        { dr: 1, dc: 1 },  // Diagonal Abajo-Derecha
        { dr: 1, dc: -1 }, // Diagonal Abajo-Izquierda
        { dr: 0, dc: -1 }, // Horizontal Izquierda (Permite la búsqueda inversa)
        { dr: -1, dc: 0 }, // Vertical Arriba (Permite la búsqueda inversa)
        { dr: -1, dc: -1 },// Diagonal Arriba-Izquierda (Permite la búsqueda inversa)
        { dr: -1, dc: 1 }, // Diagonal Arriba-Derecha (Permite la búsqueda inversa)
    ];

    for (let attempt = 0; attempt < MAX_PLACEMENT_ATTEMPTS; attempt++) {
        const dir = directions[Math.floor(Math.random() * directions.length)];
        const { dr, dc } = dir;

        // Limitar el punto de inicio para que la palabra no se salga de la cuadrícula
        const startR = Math.floor(Math.random() * GRID_SIZE);
        const startC = Math.floor(Math.random() * GRID_SIZE);

        let canPlace = true;
        let cellsToUse = [];

        // 1. Verificar si la palabra cabe y si hay colisiones
        for (let i = 0; i < wordLength; i++) {
            const r = startR + i * dr;
            const c = startC + i * dc;

            // Verificar límites
            if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) {
                canPlace = false;
                break;
            }

            const currentCell = grid[r][c];
            // Si la celda tiene una letra diferente, hay colisión
            if (currentCell !== '' && currentCell !== word[i]) {
                canPlace = false;
                break;
            }
            cellsToUse.push({ r, c });
        }

        if (canPlace) {
            // 2. Colocar la palabra
            cellsToUse.forEach((coord, i) => {
                grid[coord.r][coord.c] = word[i];
            });
            return true;
        }
    }
    return false; // No se pudo colocar la palabra
}

/**
 * Rellena las celdas vacías de la cuadrícula con letras aleatorias.
 */
function fillEmptyCells() {
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            if (gameGrid[r][c] === '') {
                gameGrid[r][c] = generateRandomLetter();
            }
        }
    }
}

/**
 * Crea la cuadrícula del juego, incluyendo la colocación de palabras y el relleno.
 * Intenta regenerar la cuadrícula si la colocación falla (recursión limitada).
 */
function createGameGrid(attempt = 0) {
    if (attempt >= 5) { // Limitar la recursión para evitar bucles infinitos
        messageArea.textContent = 'Error: No se pudo generar la sopa de letras. Reinicia el juego.';
        return;
    }

    initializeGrid();
    let success = true;

    // Intentar colocar todas las palabras
    for (const word of WORDS_TO_FIND) {
        if (!placeWord(word, gameGrid)) {
            // Si falla, intentamos una nueva cuadrícula.
            return createGameGrid(attempt + 1);
        }
    }

    fillEmptyCells();
}

// --- Renderizado y Vista del Juego ---

/**
 * Renderiza la cuadrícula de letras en el DOM.
 */
function renderGrid() {
    // Establecer el tamaño de la cuadrícula en CSS a través de una variable
    gridElement.style.setProperty('--grid-size', GRID_SIZE);
    gridElement.innerHTML = ''; // Limpiar cuadrícula anterior

    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.textContent = gameGrid[r][c]; // Asignar la letra de la matriz
            cell.dataset.r = r; // Fila (data-r)
            cell.dataset.c = c; // Columna (data-c)

            // Si la celda pertenece a una palabra encontrada previamente, marcarla
            if (isCellFoundInDom(r, c)) {
                 cell.classList.add('found');
            }

            gridElement.appendChild(cell);
        }
    }
}

/**
 * Renderiza la lista de palabras a buscar.
 */
function renderWordList() {
    wordListElement.innerHTML = '';
    WORDS_TO_FIND.forEach(word => {
        const li = document.createElement('li');
        li.textContent = word;
        if (foundWords.has(word)) {
            li.classList.add('found'); // Tachado si ya se encontró
        }
        wordListElement.appendChild(li);
    });
}

/**
 * Verifica si una celda tiene la clase 'found' (útil para la regeneración).
 * @param {number} r Fila.
 * @param {number} c Columna.
 * @returns {boolean} True si la celda ya fue marcada como encontrada.
 */
function isCellFoundInDom(r, c) {
     const cellElement = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
     return cellElement && cellElement.classList.contains('found');
}


// --- Lógica de Selección y Validación ---

/**
 * Calcula y devuelve todas las celdas en la línea recta entre el inicio y el fin.
 * Solo permite selección horizontal, vertical o diagonal.
 * @param {HTMLElement} start Celda de inicio.
 * @param {HTMLElement} end Celda de fin.
 * @returns {Array<HTMLElement>} Celdas seleccionadas.
 */
function getCellsInSelection(start, end) {
    const cells = [];
    const r1 = parseInt(start.dataset.r);
    const c1 = parseInt(start.dataset.c);
    const r2 = parseInt(end.dataset.r);
    const c2 = parseInt(end.dataset.c);

    // 1. Calcular dirección (dr: cambio de fila, dc: cambio de columna)
    const dr = r2 === r1 ? 0 : (r2 > r1 ? 1 : -1);
    const dc = c2 === c1 ? 0 : (c2 > c1 ? 1 : -1);

    // 2. Validación de Línea Recta: Debe ser H, V o Diagonal.
    // Una selección es válida si:
    // a) dr=0 o dc=0 (Horizontal o Vertical)
    // b) O si el valor absoluto de la diferencia en filas es igual a la diferencia en columnas (Diagonal)
    const isHorizontalOrVertical = (dr === 0 && dc !== 0) || (dc === 0 && dr !== 0);
    const isDiagonal = dr !== 0 && dc !== 0 && Math.abs(r2 - r1) === Math.abs(c2 - c1);

    if (!isHorizontalOrVertical && !isDiagonal) {
        return [];
    }
    
    // 3. Recorrer y recopilar celdas
    let r = r1;
    let c = c1;

    while (true) {
        const cell = document.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`);
        if (cell) cells.push(cell);

        if (r === r2 && c === c2) break; // Si llegamos al final, terminamos.

        // Avanzar a la siguiente celda en la dirección calculada
        r += dr;
        c += dc;

        // Si nos pasamos de la celda final, algo salió mal (corte de seguridad)
        if ((dr > 0 && r > r2) || (dr < 0 && r < r2) || 
            (dc > 0 && c > c2) || (dc < 0 && c < c2)) {
            break;
        }

        // Si la selección es solo de una celda
        if (cells.length > 0 && r === r1 && c === c1) break;
    }
    return cells;
}

/**
 * Verifica si la palabra formada por las celdas seleccionadas es una de las palabras a buscar.
 * @param {Array<HTMLElement>} cells Celdas seleccionadas.
 * @returns {string|null} La palabra encontrada (si aplica) o null.
 */
function checkSelection(cells) {
    if (cells.length === 0) return null;

    let word = cells.map(cell => cell.textContent).join('');
    let reversedWord = word.split('').reverse().join('');

    // Verificar palabra en dirección normal
    if (WORDS_TO_FIND.includes(word) && !foundWords.has(word)) {
        return word;
    // Verificar palabra en dirección inversa
    } else if (WORDS_TO_FIND.includes(reversedWord) && !foundWords.has(reversedWord)) {
        return reversedWord;
    }
    return null;
}

/**
 * Aplica la clase 'selected' a las celdas de la selección temporal.
 * @param {Array<HTMLElement>} cells Celdas a resaltar.
 */
function highlightSelection(cells) {
    document.querySelectorAll('.cell.selected').forEach(cell => cell.classList.remove('selected'));
    cells.forEach(cell => {
        // Solo resaltar si no ha sido encontrada ya
        if (!cell.classList.contains('found')) {
            cell.classList.add('selected');
        }
    });
}

/**
 * Limpia el estado de selección actual (visual y variables).
 */
function clearSelection() {
    document.querySelectorAll('.cell.selected').forEach(cell => cell.classList.remove('selected'));
    startCell = null;
    endCell = null;
    isDrawing = false;
}


// --- Event Handlers (Mouse) ---

function handleMouseDown(e) {
    const target = e.target.closest('.cell');
    if (target && !target.classList.contains('found')) {
        isDrawing = true;
        startCell = target;
        highlightSelection([startCell]);
    }
}

function handleMouseMove(e) {
    if (!isDrawing || !startCell) return;
    const target = e.target.closest('.cell');
    if (target && !target.classList.contains('found')) {
        endCell = target;
        const cells = getCellsInSelection(startCell, endCell);
        highlightSelection(cells);
    }
}

function handleMouseUp(e) {
    if (isDrawing && startCell) {
        // Usar endCell si existe, o startCell si solo es un click/tap
        const selectionEnd = endCell || startCell;
        const cells = getCellsInSelection(startCell, selectionEnd);
        const foundWord = checkSelection(cells);

        if (foundWord) {
            cells.forEach(cell => cell.classList.add('found'));
            foundWords.add(foundWord);
            renderWordList();
            messageArea.textContent = `¡"${foundWord}" encontrada! 🎉`;
        } else if (cells.length > 0) {
            // Mostrar mensaje de intento fallido solo si la selección fue una línea válida
            messageArea.textContent = 'Inténtalo de nuevo. Esa no es una palabra clave.';
        }
    }
    clearSelection();

    // Comprobar la condición de victoria
    if (foundWords.size === WORDS_TO_FIND.length) {
        setTimeout(() => {
            messageArea.textContent = '¡Juego Completado! Encontraste todos los términos. 🏆';
        }, 100);
    }
}


// --- Event Handlers (Touch para Dispositivos Táctiles) ---

/**
 * Obtiene la celda bajo el punto de contacto táctil.
 */
function getTouchTargetCell(e) {
    const touch = e.touches[0];
    // Usar document.elementFromPoint para encontrar el elemento bajo la coordenada táctil
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    return target && target.closest('.cell');
}

function handleTouchStart(e) {
    const target = getTouchTargetCell(e);
    if (target && !target.classList.contains('found')) {
        e.preventDefault(); // Prevenir el desplazamiento de la página
        isDrawing = true;
        startCell = target;
        endCell = target; // Inicializar endCell al empezar el toque
        highlightSelection([startCell]);
    }
}

function handleTouchMove(e) {
    if (!isDrawing || !startCell) return;
    e.preventDefault();
    const target = getTouchTargetCell(e);

    if (target && !target.classList.contains('found') && target !== endCell) {
        endCell = target;
        const cells = getCellsInSelection(startCell, endCell);
        highlightSelection(cells);
    }
}

function handleTouchEnd(e) {
    // La lógica de validación es la misma que para mouseup
    handleMouseUp(e);
}


// --- Función Principal de Inicialización ---

function initializeGame() {
    createGameGrid();
    foundWords.clear();
    renderGrid();
    renderWordList();
    clearSelection();
    messageArea.textContent = '¡A buscar! Selecciona la primera y la última letra de una palabra.';
}

// --- Asignación de Eventos ---

// Eventos de Mouse
gridElement.addEventListener('mousedown', handleMouseDown);
document.addEventListener('mousemove', handleMouseMove);
document.addEventListener('mouseup', handleMouseUp);

// Eventos Táctiles (para mejor compatibilidad con dispositivos móviles)
gridElement.addEventListener('touchstart', handleTouchStart, { passive: false });
document.addEventListener('touchmove', handleTouchMove, { passive: false });
document.addEventListener('touchend', handleTouchEnd);

// Evento de Botón
restartButton.addEventListener('click', initializeGame);

// Iniciar el juego al cargar la página
initializeGame();