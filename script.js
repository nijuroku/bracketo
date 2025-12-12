// Variables globales
let participants = [];
let rounds = 3;
let currentRound = 1;
let groupMatches = [];
let eliminationMatches = [];
let eliminationRound = 1;
let groupResults = [];
let eliminationResults = [];
let matchHistory = new Map(); // Para rastrear qué enfrentamientos ya ocurrieron
let staffPoints = 0; // Puntos fijos para el Staff

// Elementos del DOM
const participantNameInput = document.getElementById('participant-name');
const addParticipantBtn = document.getElementById('add-participant');
const participantsList = document.getElementById('participants-list');
const roundsValue = document.getElementById('rounds-value');
const decreaseRoundsBtn = document.getElementById('decrease-rounds');
const increaseRoundsBtn = document.getElementById('increase-rounds');
const staffPointsRadios = document.querySelectorAll('input[name="staff-points"]');
const createBracketBtn = document.getElementById('create-bracket');
const groupStageContainer = document.getElementById('group-stage-container');
const resultsContainer = document.getElementById('results-container');
const resultsTableBody = document.getElementById('results-table-body');
const createEliminationBtn = document.getElementById('create-elimination');
const eliminationStageContainer = document.getElementById('elimination-stage-container');
const eliminationResultsContainer = document.getElementById('elimination-results-container');
const eliminationResultsTableBody = document.getElementById('elimination-results-table-body');
const statusMessage = document.getElementById('status-message');

// Event listeners
document.addEventListener('DOMContentLoaded', initApp);
addParticipantBtn.addEventListener('click', addParticipant);
participantNameInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter') addParticipant();
});
decreaseRoundsBtn.addEventListener('click', () => changeRounds(-1));
increaseRoundsBtn.addEventListener('click', () => changeRounds(1));
staffPointsRadios.forEach(radio => {
    radio.addEventListener('change', function() {
        staffPoints = parseInt(this.value);
        showStatusMessage(`Puntos del Staff configurados a ${staffPoints}`, 'info');
    });
});
createBracketBtn.addEventListener('click', createGroupStageBracket);
createEliminationBtn.addEventListener('click', createEliminationBracket);

// Inicializar la aplicación
function initApp() {
    updateParticipantsList();
    updateRoundsValue();
    // Configurar puntos del Staff por defecto
    staffPoints = 0;
}

// Agregar participante
function addParticipant() {
    const name = participantNameInput.value.trim();
    
    if (name === '') {
        showStatusMessage('Por favor ingresa un nombre para el participante', 'error');
        return;
    }
    
    if (participants.includes(name)) {
        showStatusMessage('Este participante ya ha sido agregado', 'error');
        return;
    }
    
    participants.push(name);
    participantNameInput.value = '';
    updateParticipantsList();
    showStatusMessage(`Participante "${name}" agregado correctamente`, 'success');
}

// Actualizar lista de participantes en la UI
function updateParticipantsList() {
    participantsList.innerHTML = '';
    
    if (participants.length === 0) {
        participantsList.innerHTML = '<p style="text-align: center; color: #7f8c8d;">No hay participantes agregados</p>';
        return;
    }
    
    participants.forEach((participant, index) => {
        const participantItem = document.createElement('div');
        participantItem.className = 'participant-item';
        
        participantItem.innerHTML = `
            <div class="participant-name">
                <i class="fas fa-user"></i>
                <span>${participant}</span>
            </div>
            <button class="remove-participant" data-index="${index}">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        participantsList.appendChild(participantItem);
    });
    
    // Agregar event listeners a los botones de eliminar
    document.querySelectorAll('.remove-participant').forEach(btn => {
        btn.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            removeParticipant(index);
        });
    });
}

// Eliminar participante
function removeParticipant(index) {
    const removedParticipant = participants[index];
    participants.splice(index, 1);
    updateParticipantsList();
    showStatusMessage(`Participante "${removedParticipant}" eliminado`, 'info');
}

// Cambiar cantidad de rondas
function changeRounds(change) {
    rounds += change;
    
    if (rounds < 1) rounds = 1;
    if (rounds > 10) rounds = 10;
    
    updateRoundsValue();
}

// Actualizar valor de rondas en la UI
function updateRoundsValue() {
    roundsValue.textContent = rounds;
}

// Crear bracket de fase de grupos (con Staff fantasma)
function createGroupStageBracket() {
    if (participants.length < 2) {
        showStatusMessage('Se necesitan al menos 2 participantes para crear un bracket', 'error');
        return;
    }
    
    // Resetear variables
    currentRound = 1;
    groupMatches = [];
    groupResults = [];
    matchHistory.clear();
    
    // Generar enfrentamientos para la primera ronda
    generateRoundMatches();
    
    // Mostrar el bracket
    renderGroupStageBracket();
    
    showStatusMessage(`Bracket con Staff fantasma creado con ${participants.length} participantes y ${rounds} rondas`, 'success');
}

// Generar enfrentamientos para una ronda (con Staff fantasma)
function generateRoundMatches() {
    groupMatches = [];
    
    // Crear una copia de los participantes
    let availableParticipants = [...participants];
    
    // Si hay un número impar de participantes, uno juega contra el Staff
    let staffParticipant = null;
    if (availableParticipants.length % 2 !== 0) {
        // Seleccionar aleatoriamente quién juega contra el Staff
        const randomIndex = Math.floor(Math.random() * availableParticipants.length);
        staffParticipant = availableParticipants.splice(randomIndex, 1)[0];
    }
    
    // Mezclar los participantes para aleatorizar los enfrentamientos
    shuffleArray(availableParticipants);
    
    // Crear enfrentamientos normales para esta ronda
    for (let i = 0; i < availableParticipants.length; i += 2) {
        const participant1 = availableParticipants[i];
        const participant2 = availableParticipants[i + 1];
        
        // Verificar si ya se enfrentaron antes
        const matchKey = getMatchKey(participant1, participant2);
        const alreadyPlayed = matchHistory.has(matchKey);
        
        groupMatches.push({
            participant1: participant1,
            participant2: participant2,
            points1: null,
            points2: null,
            round: currentRound,
            completed: false,
            alreadyPlayed: alreadyPlayed,
            isGhostMatch: false
        });
    }
    
    // Si hay un participante que juega contra el Staff, agregar ese enfrentamiento
    if (staffParticipant) {
        groupMatches.push({
            participant1: staffParticipant,
            participant2: "Staff", // Staff fantasma
            points1: null,
            points2: staffPoints, // Puntos fijos del Staff
            round: currentRound,
            completed: false,
            isGhostMatch: true,
            staffPoints: staffPoints
        });
    }
}

// Obtener clave única para un enfrentamiento
function getMatchKey(participant1, participant2) {
    if (!participant1 || !participant2) return '';
    return [participant1, participant2].sort().join('-');
}

// Función para mezclar un array (algoritmo de Fisher-Yates)
function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
}

// Renderizar el bracket de fase de grupos
function renderGroupStageBracket() {
    groupStageContainer.innerHTML = '';
    
    const roundTitle = document.createElement('div');
    roundTitle.className = 'round-title';
    roundTitle.textContent = `Ronda ${currentRound} de ${rounds} (Staff Fantasma: ${staffPoints} pts)`;
    groupStageContainer.appendChild(roundTitle);
    
    // Información del formato con Staff
    const ghostMatchInfo = document.createElement('div');
    ghostMatchInfo.className = 'ghost-match-info';
    ghostMatchInfo.innerHTML = `
        <h4><i class="fas fa-ghost"></i> Enfrentamientos contra el Staff</h4>
        <p>Cuando un participante no tiene oponente, juega contra <strong>"el Staff"</strong> (${staffPoints} puntos fijos). El participante puede ganar puntos superando los ${staffPoints} puntos del Staff.</p>
    `;
    groupStageContainer.appendChild(ghostMatchInfo);
    
    // Crear los enfrentamientos
    groupMatches.forEach((match, index) => {
        const matchElement = document.createElement('div');
        matchElement.className = `match ${match.completed ? 'completed' : ''} ${match.isGhostMatch ? 'ghost' : ''}`;
        
        if (match.isGhostMatch) {
            // Enfrentamiento contra el Staff
            matchElement.innerHTML = `
                <div class="match-header ghost">
                    <span><i class="fas fa-ghost ghost-icon"></i> VS Staff</span>
                    <span class="match-number">Enfrentamiento ${index + 1}</span>
                </div>
                <div class="participant-input">
                    <span>${match.participant1}</span>
                    <input type="number" min="0" data-match-index="${index}" data-participant="1" 
                           placeholder="Puntos del participante" value="${match.points1 || ''}">
                    <span class="points-label">pts</span>
                </div>
                <div class="participant-input">
                    <input type="text" class="staff-input" value="Staff" disabled>
                    <input type="number" min="0" data-match-index="${index}" data-participant="2" 
                           placeholder="Puntos del Staff" value="${match.points2 || ''}" disabled>
                    <span class="points-label">pts</span>
                </div>
                <div style="text-align: center; color: #8e44ad; font-style: italic; margin-top: 5px;">
                    El Staff tiene ${staffPoints} puntos fijos. ¡Supera esta marca para ganar!
                </div>
            `;
        } else {
            // Enfrentamiento normal
            const alreadyPlayedText = match.alreadyPlayed ? 
                '<span style="color: #e67e22; font-size: 0.8rem;"><i class="fas fa-exclamation-triangle"></i> Ya se enfrentaron antes</span>' : '';
            
            matchElement.innerHTML = `
                <div class="match-header">
                    <span>Enfrentamiento</span>
                    <span class="match-number">Partido ${index + 1}</span>
                </div>
                ${alreadyPlayedText}
                <div class="participant-input">
                    <span>${match.participant1}</span>
                    <input type="number" min="0" data-match-index="${index}" data-participant="1" 
                           placeholder="Puntos" value="${match.points1 || ''}">
                    <span class="points-label">pts</span>
                </div>
                <div class="participant-input">
                    <span>${match.participant2}</span>
                    <input type="number" min="0" data-match-index="${index}" data-participant="2" 
                           placeholder="Puntos" value="${match.points2 || ''}">
                    <span class="points-label">pts</span>
                </div>
            `;
        }
        
        groupStageContainer.appendChild(matchElement);
    });
    
    // Agregar botón para siguiente ronda
    const nextRoundBtn = document.createElement('button');
    nextRoundBtn.id = 'next-round-btn';
    nextRoundBtn.className = 'next-round-btn secondary';
    nextRoundBtn.innerHTML = '<i class="fas fa-arrow-right"></i> Siguiente Ronda';
    nextRoundBtn.disabled = !allMatchesCompleted();
    nextRoundBtn.addEventListener('click', goToNextRound);
    groupStageContainer.appendChild(nextRoundBtn);
    
    // Ocultar resultados previos si existen
    resultsContainer.classList.add('hidden');
    eliminationStageContainer.classList.add('hidden');
    eliminationResultsContainer.classList.add('hidden');
    
    // Agregar event listeners a los inputs de puntos
    addPointsInputListeners();
}

// Verificar si todos los enfrentamientos están completos
function allMatchesCompleted() {
    return groupMatches.every(match => {
        if (match.isGhostMatch) {
            // Para enfrentamientos contra el Staff, solo el participante necesita puntos
            return match.points1 !== null && match.points1 !== '';
        } else {
            // Para enfrentamientos normales, ambos necesitan puntos
            return match.points1 !== null && match.points2 !== null && 
                   match.points1 !== '' && match.points2 !== '';
        }
    });
}

// Ir a la siguiente ronda
function goToNextRound() {
    // Guardar los puntos de los enfrentamientos
    saveMatchPoints();
    
    // Registrar enfrentamientos en el historial
    registerMatchesInHistory();
    
    // Calcular resultados acumulados
    calculateGroupResults();
    
    // Si es la última ronda, mostrar resultados
    if (currentRound >= rounds) {
        showGroupResults();
        return;
    }
    
    // Ir a la siguiente ronda
    currentRound++;
    generateRoundMatches();
    renderGroupStageBracket();
    
    showStatusMessage(`Avanzando a la ronda ${currentRound}`, 'info');
}

// Guardar puntos de los enfrentamientos
function saveMatchPoints() {
    document.querySelectorAll('.match input[type="number"]:not([disabled])').forEach(input => {
        const matchIndex = parseInt(input.getAttribute('data-match-index'));
        const participant = input.getAttribute('data-participant');
        const points = input.value !== '' ? parseInt(input.value) : null;
        
        if (participant === '1') {
            groupMatches[matchIndex].points1 = points;
        } else if (!groupMatches[matchIndex].isGhostMatch) {
            // Solo actualizar puntos del participante 2 si no es un enfrentamiento contra el Staff
            groupMatches[matchIndex].points2 = points;
        }
        
        // Marcar como completado
        if (groupMatches[matchIndex].isGhostMatch) {
            // Para enfrentamientos contra el Staff
            if (groupMatches[matchIndex].points1 !== null && groupMatches[matchIndex].points1 !== '') {
                groupMatches[matchIndex].completed = true;
            }
        } else {
            // Para enfrentamientos normales
            if (groupMatches[matchIndex].points1 !== null && groupMatches[matchIndex].points2 !== null &&
                groupMatches[matchIndex].points1 !== '' && groupMatches[matchIndex].points2 !== '') {
                groupMatches[matchIndex].completed = true;
            }
        }
    });
}

// Registrar enfrentamientos en el historial
function registerMatchesInHistory() {
    groupMatches.forEach(match => {
        if (match.participant1 && match.participant2 && !match.isGhostMatch) {
            const matchKey = getMatchKey(match.participant1, match.participant2);
            matchHistory.set(matchKey, true);
        }
    });
}

// Calcular resultados de la fase de grupos
function calculateGroupResults() {
    // Inicializar resultados
    participants.forEach(participant => {
        const existingResult = groupResults.find(r => r.name === participant);
        
        if (!existingResult) {
            groupResults.push({
                name: participant,
                totalPoints: 0,
                wins: 0,
                matchesPlayed: 0,
                matchesVsStaff: 0,
                winsVsStaff: 0
            });
        }
    });
    
    // Calcular puntos, victorias y partidos jugados
    groupMatches.forEach(match => {
        if (match.isGhostMatch) {
            // Enfrentamiento contra el Staff
            const result = groupResults.find(r => r.name === match.participant1);
            
            if (result && match.points1 !== null) {
                // Sumar puntos
                result.totalPoints += match.points1;
                
                // Contar partido jugado
                result.matchesPlayed += 1;
                result.matchesVsStaff += 1;
                
                // Determinar si ganó contra el Staff
                if (match.points1 > match.points2) {
                    result.wins += 1;
                    result.winsVsStaff += 1;
                }
            }
        } else {
            // Enfrentamiento normal
            if (match.points1 !== null && match.points2 !== null) {
                const result1 = groupResults.find(r => r.name === match.participant1);
                const result2 = groupResults.find(r => r.name === match.participant2);
                
                if (result1 && result2) {
                    // Sumar puntos
                    result1.totalPoints += match.points1;
                    result2.totalPoints += match.points2;
                    
                    // Contar partidos jugados
                    result1.matchesPlayed += 1;
                    result2.matchesPlayed += 1;
                    
                    // Determinar ganador
                    if (match.points1 > match.points2) {
                        result1.wins += 1;
                    } else if (match.points2 > match.points1) {
                        result2.wins += 1;
                    }
                }
            }
        }
    });
    
    // Ordenar por puntos (y luego por victorias si hay empate)
    groupResults.sort((a, b) => {
        if (b.totalPoints !== a.totalPoints) {
            return b.totalPoints - a.totalPoints;
        }
        if (b.wins !== a.wins) {
            return b.wins - a.wins;
        }
        return b.matchesPlayed - a.matchesPlayed;
    });
}

// Mostrar resultados de la fase de grupos
function showGroupResults() {
    saveMatchPoints();
    registerMatchesInHistory();
    calculateGroupResults();
    
    // Renderizar tabla de resultados
    resultsTableBody.innerHTML = '';
    
    groupResults.forEach((result, index) => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td class="check-column">
                <input type="checkbox" id="participant-${index}" data-participant="${result.name}">
            </td>
            <td>${result.name}</td>
            <td><strong>${result.totalPoints}</strong></td>
            <td>${result.wins} ${result.winsVsStaff > 0 ? `(${result.winsVsStaff} vs Staff)` : ''}</td>
            <td>${result.matchesPlayed}</td>
            <td>${result.matchesVsStaff} ${result.winsVsStaff > 0 ? `(${result.winsVsStaff} ganados)` : ''}</td>
        `;
        
        resultsTableBody.appendChild(row);
    });
    
    // Ocultar bracket y mostrar resultados
    groupStageContainer.innerHTML = '';
    resultsContainer.classList.remove('hidden');
    
    showStatusMessage('Fase de grupos completada. Selecciona participantes para la fase eliminatoria', 'success');
    
    // Agregar event listeners a los checkboxes
    document.querySelectorAll('#results-table-body input[type="checkbox"]').forEach(checkbox => {
        checkbox.addEventListener('change', updateEliminationButtonState);
    });
}

// Actualizar estado del botón de creación de bracket eliminatorio
function updateEliminationButtonState() {
    const selectedParticipants = document.querySelectorAll('#results-table-body input[type="checkbox"]:checked');
    
    // Solo habilitar si se seleccionan 2, 4 u 8 participantes
    const validCounts = [2, 4, 8];
    createEliminationBtn.disabled = !validCounts.includes(selectedParticipants.length);
}

// Crear bracket de fase eliminatoria
function createEliminationBracket() {
    const selectedCheckboxes = document.querySelectorAll('#results-table-body input[type="checkbox"]:checked');
    
    if (selectedCheckboxes.length === 0) {
        showStatusMessage('Selecciona al menos 2 participantes para la fase eliminatoria', 'error');
        return;
    }
    
    const validCounts = [2, 4, 8];
    if (!validCounts.includes(selectedCheckboxes.length)) {
        showStatusMessage('Selecciona 2, 4 u 8 participantes para la fase eliminatoria', 'error');
        return;
    }
    
    // Obtener participantes seleccionados
    const selectedParticipants = Array.from(selectedCheckboxes).map(cb => cb.getAttribute('data-participant'));
    
    // Resetear variables de eliminación
    eliminationMatches = [];
    eliminationRound = 1;
    eliminationResults = [];
    
    // Crear enfrentamientos para la primera ronda
    createEliminationRoundMatches(selectedParticipants);
    
    // Mostrar el bracket de eliminación
    renderEliminationBracket();
    
    // Ocultar resultados de grupos y mostrar bracket de eliminación
    resultsContainer.classList.add('hidden');
    eliminationStageContainer.classList.remove('hidden');
    
    showStatusMessage(`Bracket de fase eliminatoria creado con ${selectedParticipants.length} participantes`, 'success');
}

// Crear enfrentamientos para una ronda eliminatoria
function createEliminationRoundMatches(participantsList) {
    eliminationMatches = [];
    
    // Ordenar participantes por su posición en la fase de grupos
    const sortedParticipants = participantsList.sort((a, b) => {
        const indexA = groupResults.findIndex(r => r.name === a);
        const indexB = groupResults.findIndex(r => r.name === b);
        return indexA - indexB;
    });
    
    // Crear enfrentamientos (1° vs último, 2° vs penúltimo, etc.)
    for (let i = 0; i < sortedParticipants.length / 2; i++) {
        eliminationMatches.push({
            participant1: sortedParticipants[i],
            participant2: sortedParticipants[sortedParticipants.length - 1 - i],
            points1: null,
            points2: null,
            round: eliminationRound,
            completed: false,
            winner: null
        });
    }
}

// Renderizar bracket de fase eliminatoria
function renderEliminationBracket() {
    eliminationStageContainer.innerHTML = '';
    
    const bracketTitle = document.createElement('h3');
    bracketTitle.innerHTML = '<i class="fas fa-chess-knight"></i> Fase Eliminatoria';
    eliminationStageContainer.appendChild(bracketTitle);
    
    const bracketElement = document.createElement('div');
    bracketElement.className = 'elimination-bracket';
    
    // Crear visualización de todas las rondas
    const totalRounds = Math.log2(eliminationMatches.length * 2);
    
    for (let roundNum = 1; roundNum <= totalRounds; roundNum++) {
        const roundElement = document.createElement('div');
        roundElement.className = 'elimination-round';
        
        const roundTitle = document.createElement('div');
        roundTitle.className = 'round-title';
        roundTitle.textContent = `Ronda ${roundNum}`;
        roundElement.appendChild(roundTitle);
        
        // Obtener enfrentamientos de esta ronda
        const roundMatches = eliminationMatches.filter(match => match.round === roundNum);
        
        // Si es la ronda final (campeón)
        if (roundNum === totalRounds && roundMatches.length === 1) {
            const championMatch = roundMatches[0];
            const championElement = document.createElement('div');
            championElement.className = 'elimination-match champion';
            
            if (championMatch.winner) {
                championElement.innerHTML = `
                    <div style="font-size: 1.5rem; margin-bottom: 10px;">🏆</div>
                    <div>CAMPEÓN</div>
                    <div style="font-size: 1.3rem; margin-top: 10px;">${championMatch.winner}</div>
                `;
            } else {
                championElement.textContent = 'Campeón por definirse';
            }
            
            roundElement.appendChild(championElement);
        } else {
            // Mostrar enfrentamientos normales
            roundMatches.forEach((match, index) => {
                const matchElement = document.createElement('div');
                matchElement.className = `elimination-match ${match.completed ? 'winner-decided' : ''}`;
                matchElement.innerHTML = `
                    <div class="match-header">Enfrentamiento ${index + 1}</div>
                    <div class="participant-input">
                        <span>${match.participant1}</span>
                        <input type="number" min="0" data-match-id="${match.round}-${index}" data-participant="1" 
                               placeholder="Puntos" value="${match.points1 || ''}">
                        <span class="points-label">pts</span>
                    </div>
                    <div class="participant-input">
                        <span>${match.participant2}</span>
                        <input type="number" min="0" data-match-id="${match.round}-${index}" data-participant="2" 
                               placeholder="Puntos" value="${match.points2 || ''}">
                        <span class="points-label">pts</span>
                    </div>
                `;
                roundElement.appendChild(matchElement);
            });
        }
        
        bracketElement.appendChild(roundElement);
    }
    
    eliminationStageContainer.appendChild(bracketElement);
    
    // Agregar botón para avanzar a siguiente ronda de eliminación
    const nextEliminationRoundBtn = document.createElement('button');
    nextEliminationRoundBtn.id = 'next-elimination-round-btn';
    nextEliminationRoundBtn.className = 'next-round-btn elimination';
    nextEliminationRoundBtn.innerHTML = '<i class="fas fa-arrow-right"></i> Siguiente Ronda Eliminatoria';
    nextEliminationRoundBtn.disabled = !allEliminationMatchesCompleted();
    nextEliminationRoundBtn.addEventListener('click', goToNextEliminationRound);
    eliminationStageContainer.appendChild(nextEliminationRoundBtn);
    
    // Agregar event listeners a los inputs de puntos
    addEliminationPointsInputListeners();
    
    // Ocultar resultados de eliminación si existen
    eliminationResultsContainer.classList.add('hidden');
}

// Verificar si todos los enfrentamientos de eliminación están completos
function allEliminationMatchesCompleted() {
    const currentRoundMatches = eliminationMatches.filter(match => match.round === eliminationRound);
    return currentRoundMatches.every(match => 
        match.points1 !== null && match.points2 !== null && 
        match.points1 !== '' && match.points2 !== ''
    );
}

// Ir a la siguiente ronda de eliminación
function goToNextEliminationRound() {
    // Guardar puntos de los enfrentamientos actuales
    saveEliminationMatchPoints();
    
    // Determinar ganadores
    determineEliminationWinners();
    
    // Calcular si es la última ronda
    const currentRoundMatches = eliminationMatches.filter(match => match.round === eliminationRound);
    const winners = currentRoundMatches.map(match => match.winner);
    
    // Si solo queda un ganador, mostrar resultados finales
    if (winners.length === 1) {
        showEliminationResults();
        return;
    }
    
    // Crear siguiente ronda
    eliminationRound++;
    createEliminationRoundMatches(winners);
    renderEliminationBracket();
    
    showStatusMessage(`Avanzando a la ronda eliminatoria ${eliminationRound}`, 'info');
}

// Guardar puntos de los enfrentamientos de eliminación
function saveEliminationMatchPoints() {
    document.querySelectorAll('.elimination-match input[type="number"]').forEach(input => {
        const matchId = input.getAttribute('data-match-id');
        const [roundNum, matchIndex] = matchId.split('-').map(Number);
        
        // Encontrar el enfrentamiento correspondiente
        const roundMatches = eliminationMatches.filter(match => match.round === roundNum);
        const match = roundMatches[matchIndex];
        
        if (match) {
            const participant = input.getAttribute('data-participant');
            const points = input.value !== '' ? parseInt(input.value) : null;
            
            if (participant === '1') {
                match.points1 = points;
            } else {
                match.points2 = points;
            }
            
            // Marcar como completado si ambos tienen puntos
            if (match.points1 !== null && match.points2 !== null) {
                match.completed = true;
            }
        }
    });
}

// Determinar ganadores de los enfrentamientos de eliminación
function determineEliminationWinners() {
    const currentRoundMatches = eliminationMatches.filter(match => match.round === eliminationRound);
    
    currentRoundMatches.forEach(match => {
        if (match.points1 !== null && match.points2 !== null) {
            if (match.points1 > match.points2) {
                match.winner = match.participant1;
            } else if (match.points2 > match.points1) {
                match.winner = match.participant2;
            } else {
                // En caso de empate, el ganador es el que tenía mejor posición en grupos
                const result1 = groupResults.find(r => r.name === match.participant1);
                const result2 = groupResults.find(r => r.name === match.participant2);
                const index1 = groupResults.indexOf(result1);
                const index2 = groupResults.indexOf(result2);
                
                match.winner = index1 < index2 ? match.participant1 : match.participant2;
            }
        }
    });
}

// Mostrar resultados de la fase eliminatoria
function showEliminationResults() {
    saveEliminationMatchPoints();
    determineEliminationWinners();
    
    // Calcular resultados finales
    calculateEliminationResults();
    
    // Renderizar tabla de resultados
    eliminationResultsTableBody.innerHTML = '';
    
    eliminationResults.forEach((result, index) => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${result.name}</td>
            <td>${result.position}</td>
            <td><strong>${result.points}</strong></td>
        `;
        
        eliminationResultsTableBody.appendChild(row);
    });
    
    // Ocultar bracket y mostrar resultados
    eliminationStageContainer.classList.add('hidden');
    eliminationResultsContainer.classList.remove('hidden');
    
    showStatusMessage('Fase eliminatoria completada', 'success');
}

// Calcular resultados de la fase eliminatoria
function calculateEliminationResults() {
    // Inicializar resultados
    const allParticipants = [];
    eliminationMatches.forEach(match => {
        if (!allParticipants.includes(match.participant1)) allParticipants.push(match.participant1);
        if (!allParticipants.includes(match.participant2)) allParticipants.push(match.participant2);
    });
    
    allParticipants.forEach(participant => {
        eliminationResults.push({
            name: participant,
            points: 0,
            position: ''
        });
    });
    
    // Sumar puntos de cada enfrentamiento
    eliminationMatches.forEach(match => {
        if (match.points1 !== null && match.points2 !== null) {
            const result1 = eliminationResults.find(r => r.name === match.participant1);
            const result2 = eliminationResults.find(r => r.name === match.participant2);
            
            if (result1) result1.points += match.points1;
            if (result2) result2.points += match.points2;
        }
    });
    
    // Determinar posiciones (campeón, subcampeón, etc.)
    const winnersByRound = {};
    eliminationMatches.forEach(match => {
        if (match.winner) {
            if (!winnersByRound[match.round]) winnersByRound[match.round] = [];
            winnersByRound[match.round].push(match.winner);
        }
    });
    
    // Asignar posiciones
    const totalRounds = Math.max(...Object.keys(winnersByRound).map(Number));
    
    eliminationResults.forEach(result => {
        // Encontrar en qué ronda fue eliminado
        let eliminatedRound = 0;
        
        for (let round = 1; round <= totalRounds; round++) {
            const roundWinners = winnersByRound[round] || [];
            
            // Si no está en los ganadores de esta ronda, fue eliminado
            if (!roundWinners.includes(result.name)) {
                eliminatedRound = round;
                break;
            }
        }
        
        // Asignar posición basada en la ronda de eliminación
        if (eliminatedRound === 0) {
            result.position = "🏆 Campeón";
        } else if (eliminatedRound === totalRounds) {
            result.position = "🥈 Subcampeón";
        } else if (eliminatedRound === totalRounds - 1) {
            result.position = "🥉 Semifinalista";
        } else {
            result.position = `Eliminado en Ronda ${eliminatedRound}`;
        }
    });
    
    // Ordenar por posición
    eliminationResults.sort((a, b) => {
        const positionOrder = {
            "🏆 Campeón": 1,
            "🥈 Subcampeón": 2,
            "🥉 Semifinalista": 3
        };
        
        const orderA = positionOrder[a.position] || 4;
        const orderB = positionOrder[b.position] || 4;
        
        if (orderA !== orderB) return orderA - orderB;
        return b.points - a.points;
    });
}

// Agregar event listeners a los inputs de puntos de grupos
function addPointsInputListeners() {
    document.querySelectorAll('.match input[type="number"]:not([disabled])').forEach(input => {
        input.addEventListener('input', function() {
            saveMatchPoints();
            const nextRoundBtn = document.getElementById('next-round-btn');
            if (nextRoundBtn) {
                nextRoundBtn.disabled = !allMatchesCompleted();
            }
        });
    });
}

// Agregar event listeners a los inputs de puntos de eliminación
function addEliminationPointsInputListeners() {
    document.querySelectorAll('.elimination-match input[type="number"]').forEach(input => {
        input.addEventListener('input', function() {
            saveEliminationMatchPoints();
            const nextEliminationRoundBtn = document.getElementById('next-elimination-round-btn');
            if (nextEliminationRoundBtn) {
                nextEliminationRoundBtn.disabled = !allEliminationMatchesCompleted();
            }
        });
    });
}

// Mostrar mensaje de estado
function showStatusMessage(message, type) {
    statusMessage.textContent = message;
    statusMessage.className = `status-message ${type}`;
    statusMessage.classList.remove('hidden');
    
    // Ocultar después de 5 segundos
    setTimeout(() => {
        statusMessage.classList.add('hidden');
    }, 5000);
}

// Datos de ejemplo para probar la aplicación
function loadSampleData() {
    // Agregar participantes de ejemplo
    const sampleParticipants = ['Ana', 'Carlos', 'María', 'Pedro', 'Laura', 'Juan', 'Sofía', 'Miguel'];
    
    sampleParticipants.forEach(participant => {
        participants.push(participant);
    });
    
    updateParticipantsList();
    showStatusMessage('Datos de ejemplo cargados. Ahora puedes crear un bracket con Staff fantasma', 'info');
}

// Cargar datos de ejemplo al inicio para facilitar la prueba
window.addEventListener('load', loadSampleData);