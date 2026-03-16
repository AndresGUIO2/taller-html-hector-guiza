/**
 * Main orchestrator for PokéTournament.
 */
document.addEventListener('DOMContentLoaded', () => {
    let playerTeam = [];
    let playerProfile = null;
    let tournamentParticipants = [];
    let currentOpponent = null;
    let battleState = null;
    let currentOffset = 0;
    const itemsPerPage = 12;

    // DOM Elements
    const searchInput = document.getElementById('poke-search');
    const searchBtn = document.getElementById('search-btn');
    const startTournamentBtn = document.getElementById('start-tournament-btn');
    const saveProfileBtn = document.getElementById('save-profile-btn');

    /**
     * Initialization logic.
     */
    async function init() {
        const storedProfile = localStorage.getItem('pokeProfile');
        if (storedProfile) {
            playerProfile = JSON.parse(storedProfile);
            PokemonUI.toggleProfileModal(false);
            PokemonUI.renderProfile(playerProfile);
            loadPage(0);
        } else {
            PokemonUI.toggleProfileModal(true);
        }
    }

    /**
     * Page loading logic.
     */
    async function loadPage(offset) {
        currentOffset = offset;
        PokemonUI.showMessage("Connecting to PC...");
        try {
            const listData = await PokemonAPI.fetchList(itemsPerPage, offset);
            const details = await Promise.all(listData.results.map(p => PokemonAPI.fetchDetails(p.name)));
            PokemonUI.renderList(details, addToTeam);
            PokemonUI.renderPagination(offset, itemsPerPage, listData.count, loadPage);
        } catch (error) {
            PokemonUI.showMessage('Error loading Pokédex', true);
        }
    }

    /**
     * Team management logic.
     */
    function addToTeam(pokemon) {
        if (playerTeam.length < 6) {
            playerTeam.push(pokemon);
            PokemonUI.renderTeam(playerTeam, removeFromTeam);
        } else {
            alert('Your team is full! (Max 6)');
        }
    }

    function removeFromTeam(index) {
        playerTeam.splice(index, 1);
        PokemonUI.renderTeam(playerTeam, removeFromTeam);
    }

    /**
     * Profile management logic.
     */
    saveProfileBtn.addEventListener('click', () => {
        const name = document.getElementById('trainer-name-input').value.trim();
        if (name) {
            playerProfile = { name, avatar: 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png' };
            localStorage.setItem('pokeProfile', JSON.stringify(playerProfile));
            PokemonUI.toggleProfileModal(false);
            init();
        }
    });

    /**
     * Tournament management logic.
     */
    startTournamentBtn.addEventListener('click', async () => {
        PokemonUI.showMessage('Preparing the Tournament...');
        tournamentParticipants = await PokeTournament.initTournament(playerProfile, playerTeam);
        PokemonUI.renderBracket(tournamentParticipants);
        
        startNextMatch();
    });

    function startNextMatch() {
        // Find next active opponent
        currentOpponent = tournamentParticipants.find(p => !p.isPlayer && p.status === 'active');
        
        if (!currentOpponent) {
            alert('CONGRATULATIONS! YOU ARE THE CHAMPION!');
            return;
        }

        startBattle();
    }

    /**
     * Turn-based battle engine using full teams (6v6).
     */
    async function startBattle() {
        if (!playerTeam.length || !currentOpponent) return;
        
        PokemonUI.showMessage('Loading match data...');
        try {
            battleState = {
                player: { team: playerTeam, currentIndex: 0, active: null },
                opponent: { team: currentOpponent.team, currentIndex: 0, active: null },
                turn: 'player'
            };

            await loadNewPokemon('player', 0);
            await loadNewPokemon('opponent', 0);

            renderActiveArena();
            PokemonUI.addLog(`Match started: ${playerProfile.name} vs ${currentOpponent.name}`);
        } catch (error) {
            console.error('Error starting battle:', error);
            alert('Failed to start match.');
        }
    }

    async function loadNewPokemon(side, index) {
        const p = battleState[side].team[index];
        const pWithMoves = await PokemonAPI.fetchMovesForPokemon(p);
        battleState[side].active = {
            poke: pWithMoves,
            hp: p.stats[0].base_stat * 2,
            maxHp: p.stats[0].base_stat * 2
        };
        battleState[side].currentIndex = index;
    }

    function renderActiveArena() {
        PokemonUI.renderTurnBattle(battleState.player.active.poke, battleState.opponent.active.poke, executeTurn);
        PokemonUI.updateHP('player', battleState.player.active.hp, battleState.player.active.maxHp);
        PokemonUI.updateHP('opponent', battleState.opponent.active.hp, battleState.opponent.active.maxHp);
    }

    async function executeTurn(moveIndex) {
        if (battleState.turn !== 'player') return;

        // Player Turn
        const move = battleState.player.active.poke.selectedMoves[moveIndex];
        const damage = Math.floor((move.power || 40) / 5);
        battleState.opponent.active.hp -= damage;
        PokemonUI.updateHP('opponent', battleState.opponent.active.hp, battleState.opponent.active.maxHp);
        PokemonUI.addLog(`${battleState.player.active.poke.name} used ${move.name} and dealt ${damage} damage.`);

        if (battleState.opponent.active.hp <= 0) {
            handleFaint('opponent');
            return;
        }

        // Opponent Turn
        battleState.turn = 'opponent';
        setTimeout(async () => {
            const opponentMove = battleState.opponent.active.poke.selectedMoves[Math.floor(Math.random() * 4)];
            const opponentDamage = Math.floor((opponentMove.power || 40) / 5);
            battleState.player.active.hp -= opponentDamage;
            PokemonUI.updateHP('player', battleState.player.active.hp, battleState.player.active.maxHp);
            PokemonUI.addLog(`${battleState.opponent.active.poke.name} used ${opponentMove.name} and dealt ${opponentDamage} damage.`);
            
            if (battleState.player.active.hp <= 0) {
                handleFaint('player');
            } else {
                battleState.turn = 'player';
            }
        }, 1500);
    }

    async function handleFaint(side) {
        const faintedName = battleState[side].active.poke.name;
        PokemonUI.addLog(`${faintedName} has fainted!`);
        
        const nextIndex = battleState[side].currentIndex + 1;
        if (nextIndex < 6) {
            PokemonUI.addLog(`Waiting for the next participant...`);
            setTimeout(async () => {
                PokemonUI.showMessage(`Sending out ${battleState[side].team[nextIndex].name}...`);
                await loadNewPokemon(side, nextIndex);
                renderActiveArena();
                battleState.turn = 'player'; // Reset turn to player for simplicity after any faint
            }, 2000);
        } else {
            if (side === 'opponent') {
                handleVictory();
            } else {
                alert('Tournament over! Your entire team has been defeated.');
                location.reload();
            }
        }
    }

    function handleVictory() {
        currentOpponent.status = 'defeated';
        alert('Match won! All opponent Pokémon defeated. Advancing...');
        PokemonUI.renderBracket(tournamentParticipants);
        document.getElementById('battle-arena').classList.add('hidden');
        document.getElementById('tournament-screen').classList.remove('hidden');
    }

    /**
     * Search functionality.
     */
    searchBtn.addEventListener('click', async () => {
        const query = searchInput.value.trim().toLowerCase();
        if (query) {
            const p = await PokemonAPI.fetchDetails(query);
            PokemonUI.renderList([p], addToTeam);
            PokemonUI.renderPagination(0, itemsPerPage, 1, loadPage);
        } else {
            loadPage(0);
        }
    });

    init();
});
