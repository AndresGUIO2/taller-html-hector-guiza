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
    let battleLocked = false;
    const itemsPerPage = 12;

    const TYPE_CHART = {
        normal: { ghost: 0, rock: 0.5, steel: 0.5 },
        fire: { fire: 0.5, water: 0.5, grass: 2, ice: 2, bug: 2, rock: 0.5, dragon: 0.5, steel: 2 },
        water: { fire: 2, water: 0.5, grass: 0.5, ground: 2, rock: 2, dragon: 0.5 },
        grass: { fire: 0.5, water: 2, grass: 0.5, poison: 0.5, ground: 2, flying: 0.5, bug: 0.5, rock: 2, dragon: 0.5, steel: 0.5 },
        electric: { water: 2, grass: 0.5, electric: 0.5, ground: 0, flying: 2, dragon: 0.5 },
        ice: { fire: 0.5, water: 0.5, grass: 2, ice: 0.5, ground: 2, flying: 2, dragon: 2, steel: 0.5 },
        fighting: { normal: 2, ice: 2, poison: 0.5, flying: 0.5, psychic: 0.5, bug: 0.5, rock: 2, ghost: 0, dark: 2, steel: 2, fairy: 0.5 },
        poison: { grass: 2, poison: 0.5, ground: 0.5, rock: 0.5, ghost: 0.5, steel: 0, fairy: 2 },
        ground: { fire: 2, grass: 0.5, electric: 2, poison: 2, flying: 0, bug: 0.5, rock: 2, steel: 2 },
        flying: { grass: 2, electric: 0.5, fighting: 2, bug: 2, rock: 0.5, steel: 0.5 },
        psychic: { fighting: 2, poison: 2, psychic: 0.5, dark: 0, steel: 0.5 },
        bug: { fire: 0.5, grass: 2, fighting: 0.5, poison: 0.5, flying: 0.5, psychic: 2, ghost: 0.5, dark: 2, steel: 0.5, fairy: 0.5 },
        rock: { fire: 2, ice: 2, fighting: 0.5, ground: 0.5, flying: 2, bug: 2, steel: 0.5 },
        ghost: { normal: 0, psychic: 2, ghost: 2, dark: 0.5 },
        dragon: { dragon: 2, steel: 0.5, fairy: 0 },
        dark: { fighting: 0.5, psychic: 2, ghost: 2, dark: 0.5, fairy: 0.5 },
        steel: { fire: 0.5, water: 0.5, electric: 0.5, ice: 2, rock: 2, steel: 0.5, fairy: 2 },
        fairy: { fighting: 2, poison: 0.5, steel: 0.5, fire: 0.5, dragon: 2, dark: 2 }
    };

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
        const storedTeam = localStorage.getItem('pokeTeam');

        if (storedProfile) {
            playerProfile = JSON.parse(storedProfile);
            PokemonUI.toggleProfileModal(false);
            PokemonUI.renderProfile(playerProfile);
            
            if (storedTeam) {
                playerTeam = JSON.parse(storedTeam);
                PokemonUI.renderTeam(playerTeam, removeFromTeam, editMoves);
            }
            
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
    async function addToTeam(pokemon) {
        if (playerTeam.length < 6) {
            // Fetch all possible moves for selection
            const moveUrls = pokemon.moves.map(m => m.move.url);
            const allMoveDetails = await Promise.all(moveUrls.map(url => PokemonAPI.fetchMove(url)));
            
            PokemonUI.renderMoveSelection(pokemon, allMoveDetails, (selectedMoves) => {
                pokemon.selectedMoves = selectedMoves;
                playerTeam.push(pokemon);
                saveTeam();
                PokemonUI.renderTeam(playerTeam, removeFromTeam, editMoves);
                loadPage(0); // Go back to list
            });
        } else {
            alert('Your team is full! (Max 6)');
        }
    }

    function removeFromTeam(index) {
        playerTeam.splice(index, 1);
        saveTeam();
        PokemonUI.renderTeam(playerTeam, removeFromTeam, editMoves);
    }

    async function editMoves(index) {
        const pokemon = playerTeam[index];
        
        const moveUrls = pokemon.moves.map(m => m.move.url);
        const allMoveDetails = await Promise.all(moveUrls.map(url => PokemonAPI.fetchMove(url)));
        
        // Open modal
        PokemonUI.renderMoveSelection(pokemon, allMoveDetails, (selectedMoves) => {
            playerTeam[index].selectedMoves = selectedMoves;
            saveTeam();
            PokemonUI.renderTeam(playerTeam, removeFromTeam, editMoves);
        });
    }

    function saveTeam() {
        localStorage.setItem('pokeTeam', JSON.stringify(playerTeam));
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
        let p = battleState[side].team[index];
        
        // If it's the player and moves are already selected, don't overwrite them
        // If it's the opponent (or moves are missing), fetch random ones
        if (!p.selectedMoves || p.selectedMoves.length === 0) {
            p = await PokemonAPI.fetchMovesForPokemon(p);
        }

        battleState[side].active = {
            poke: p,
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
        if (battleLocked || battleState.turn !== 'player') return;
        
        battleLocked = true;
        PokemonUI.toggleMoveButtons(true);

        // Player Turn
        calculateMoveEffect(moveIndex, 'player', 'opponent');

        if (battleState.opponent.active.hp <= 0) {
            handleFaint('opponent');
            return;
        }

        // Opponent Turn
        battleState.turn = 'opponent';
        setTimeout(async () => {
            const validMoves = battleState.opponent.active.poke.selectedMoves;
            if (validMoves && validMoves.length > 0) {
                const randomIdx = Math.floor(Math.random() * validMoves.length);
                calculateMoveEffect(randomIdx, 'opponent', 'player');
            }
            
            battleLocked = false;
            if (battleState.player.active.hp <= 0) {
                handleFaint('player');
            } else {
                battleState.turn = 'player';
                PokemonUI.toggleMoveButtons(false);
            }
        }, 1500);
    }

    function calculateMoveEffect(moveIndex, attackerSide, targetSide) {
        const attacker = battleState[attackerSide].active;
        const target = battleState[targetSide].active;
        const move = attacker.poke.selectedMoves[moveIndex];
        
        if (!move) {
            console.error(`Missing move at index ${moveIndex} for ${attacker.poke.name}`);
            PokemonUI.addLog(`${attacker.poke.name} couldn't move!`);
            return;
        }
        
        let multiplier = 1;
        let logMsg = "";

        // 1. Type Effectiveness
        const moveType = move.type.name;
        target.poke.types.forEach(t => {
            const eff = (TYPE_CHART[moveType] && TYPE_CHART[moveType][t.type.name] !== undefined) 
                        ? TYPE_CHART[moveType][t.type.name] 
                        : 1;
            multiplier *= eff;
        });

        if (multiplier > 1) logMsg = " It's super effective!";
        if (multiplier < 1 && multiplier > 0) logMsg = " It's not very effective...";
        if (multiplier === 0) logMsg = " It has no effect...";

        // 2. STAB
        const isStab = attacker.poke.types.some(t => t.type.name === moveType);
        if (isStab) multiplier *= 1.5;

        // 3. Critical Hit
        const isCrit = Math.random() < 0.0625;
        if (isCrit) {
            multiplier *= 1.5;
            logMsg += " A critical hit!";
        }

        // 4. Damage Formula (Physical vs Special)
        const isPhysical = move.damage_class.name === 'physical';
        
        // Stats indices in PokeAPI: 
        // 0: HP, 1: Attack, 2: Defense, 3: Special-Attack, 4: Special-Defense, 5: Speed
        const atkIdx = isPhysical ? 1 : 3;
        const defIdx = isPhysical ? 2 : 4;

        const attackStat = attacker.poke.stats[atkIdx].base_stat;
        const defenseStat = target.poke.stats[defIdx].base_stat;
        const basePower = move.power || 40;
        
        const damage = Math.floor((((basePower * attackStat) / defenseStat) / 10 + 2) * multiplier);
        
        target.hp -= damage;
        PokemonUI.updateHP(targetSide, target.hp, target.maxHp);
        PokemonUI.addLog(`${attacker.poke.name} used ${move.name}${isCrit ? '!' : '.'}${logMsg} dealt ${damage} damage.`);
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
                battleState.turn = 'player';
                battleLocked = false;
                PokemonUI.toggleMoveButtons(false);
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
        battleLocked = false;
        currentOpponent.status = 'defeated';
        
        // Simulate other matches in the same round
        PokeTournament.simulateNPCMatches();
        
        // Check if we need to advance to next round
        const activeCount = tournamentParticipants.filter(p => p.status === 'active').length;
        
        if (activeCount === 1) {
            alert('GLORY AWAITS! YOU ARE THE POKEMON TOURNAMENT CHAMPION!');
            location.reload();
            return;
        }

        alert('Match won! All opponent Pokémon defeated. The tournament advances...');
        
        // Advance winners: Remove defeated from participants list for next round logic
        tournamentParticipants = tournamentParticipants.filter(p => p.status === 'active');
        
        PokemonUI.renderBracket(tournamentParticipants);
        document.getElementById('battle-arena').classList.add('hidden');
        document.getElementById('tournament-screen').classList.remove('hidden');

        // Add "Next Match" button to bracket view (handled in ui.js or dynamic here)
        const view = document.getElementById('bracket-view');
        const nextBtn = document.createElement('button');
        nextBtn.className = 'btn-primary';
        nextBtn.id = 'proceed-to-next-match';
        nextBtn.textContent = 'Begin Next Round';
        nextBtn.style.marginTop = '2rem';
        nextBtn.addEventListener('click', startNextMatch);
        view.appendChild(nextBtn);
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
