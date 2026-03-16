/**
 * Module for DOM manipulation and advanced component rendering.
 */
const PokemonUI = (function() {
    const listContainer = document.getElementById('poke-list');
    const arenaContainer = document.getElementById('battle-arena');
    const teamSlots = document.getElementById('team-slots');
    const teamCount = document.getElementById('team-count');
    const startBtn = document.getElementById('start-tournament-btn');
    const profileModal = document.getElementById('profile-modal');

    /**
     * Renders the search/selection list.
     */
    function renderList(pokemons, onAddToTeam) {
        listContainer.innerHTML = '';
        if (!pokemons || pokemons.length === 0) {
            listContainer.innerHTML = '<p class="no-results">Search for a Pokémon to build your team.</p>';
            return;
        }
        pokemons.forEach(p => {
            const card = document.createElement('div');
            card.className = 'poke-card';
            card.innerHTML = `
                <img src="${p.sprites.other['official-artwork'].front_default}" alt="${p.name}">
                <h3>${p.name}</h3>
                <div class="poke-types">
                    ${p.types.map(t => `<span class="type-badge type-${t.type.name}">${t.type.name}</span>`).join('')}
                </div>
                <button class="btn-add-team" data-id="${p.id}">Add to Team</button>
            `;
            card.querySelector('.btn-add-team').addEventListener('click', () => onAddToTeam(p));
            listContainer.appendChild(card);
        });
    }

    /**
     * Updates the team sidebar.
     */
    function renderTeam(team, onRemove, onEdit) {
        teamSlots.innerHTML = '';
        team.forEach((p, index) => {
            const slot = document.createElement('div');
            slot.className = 'team-slot';
            slot.innerHTML = `
                <img src="${p.sprites.front_default}" alt="${p.name}">
                <div class="slot-info">
                    <span>${p.name}</span>
                    <div class="poke-types">
                        ${p.types.map(t => `<span class="type-badge type-${t.type.name}">${t.type.name}</span>`).join('')}
                    </div>
                </div>
                <div class="slot-actions">
                    <button class="btn-remove" data-index="${index}">&times;</button>
                    <button class="btn-edit-moves" data-index="${index}">📝</button>
                </div>
            `;
            slot.querySelector('.btn-remove').addEventListener('click', () => onRemove(index));
            slot.querySelector('.btn-edit-moves').addEventListener('click', () => onEdit(index));
            teamSlots.appendChild(slot);
        });
        teamCount.textContent = team.length;
        startBtn.disabled = team.length !== 6;
    }

    /**
     * Renders the turn-based battle arena.
     */
    function renderTurnBattle(playerPoke, opponentPoke, onMoveSelect) {
        arenaContainer.innerHTML = `
            <div class="battle-header">
                <h2>Tournament Match</h2>
            </div>
            <div class="battle-arena-main">
                <div class="fighter player">
                    <img src="${playerPoke.sprites.other['official-artwork'].front_default}" alt="${playerPoke.name}">
                    <div class="info">
                        <p class="name">${playerPoke.name}</p>
                        <div class="hp-container">
                            <div class="hp-bar"><div id="player-hp" class="hp-fill"></div></div>
                            <span id="player-hp-text" class="hp-values">---/---</span>
                        </div>
                    </div>
                </div>
                
                <div class="vs">VS</div>
                
                <div class="fighter opponent">
                    <img src="${opponentPoke.sprites.other['official-artwork'].front_default}" alt="${opponentPoke.name}">
                    <div class="info">
                        <p class="name">${opponentPoke.name}</p>
                        <div class="hp-container">
                            <div class="hp-bar"><div id="opponent-hp" class="hp-fill"></div></div>
                            <span id="opponent-hp-text" class="hp-values">---/---</span>
                        </div>
                    </div>
                </div>
            </div>
            <div id="battle-controls" class="battle-controls">
                <h3>Choose your Move</h3>
                <div class="moves-grid">
                    ${playerPoke.selectedMoves.map((m, i) => `
                        <button class="move-btn" data-index="${i}">
                            <strong>${m.name}</strong>
                            <div class="move-meta">
                                <span class="type-badge type-${m.type.name}">${m.type.name}</span>
                                <span class="category-icon" title="${m.damage_class.name}">
                                    ${m.damage_class.name === 'physical' ? '⚔️' : '✨'}
                                </span>
                            </div>
                            <span class="power">PWR: ${m.power || 40}</span>
                        </button>
                    `).join('')}
                </div>
            </div>
            <div id="battle-log" class="battle-log"></div>
        `;
        arenaContainer.classList.remove('hidden');
        document.getElementById('selection-screen').classList.add('hidden');
        document.getElementById('team-sidebar').classList.add('hidden');

        const moveButtons = arenaContainer.querySelectorAll('.move-btn');
        moveButtons.forEach(btn => {
            btn.addEventListener('click', () => onMoveSelect(btn.dataset.index));
        });
    }

    /**
     * Shows the tournament bracket.
     */
    function renderBracket(participants, actionLabel, onAction, customTitle) {
        const screen = document.getElementById('tournament-screen');
        const view = document.getElementById('bracket-view');
        screen.classList.remove('hidden');
        document.getElementById('selection-screen').classList.add('hidden');
        document.getElementById('battle-arena').classList.add('hidden');
        
        let title = customTitle || (participants.length > 1 ? "Tournament Matchups" : "Tournament Results");
        let bracketHTML = `<h2 class="round-title">${title}</h2>`;
        
        if (participants.length === 1) {
             bracketHTML += `
                <div class="champion-announcement">
                    <img src="${participants[0].team[0].sprites.other['official-artwork'].front_default}" style="width:200px">
                    <h3>🏆 ${participants[0].name} IS THE CHAMPION! 🏆</h3>
                    <p>The arena bows before your greatness.</p>
                </div>
                <button id="tournament-action-btn" class="btn-primary" style="margin-top:2rem">New Tournament</button>
             `;
        } else {
            bracketHTML += `<div class="bracket-rounds">`;
            for (let i = 0; i < participants.length; i += 2) {
                const p1 = participants[i];
                const p2 = participants[i+1];
                if (!p2) break;
                
                bracketHTML += `
                    <div class="match-bracket">
                        <div class="match-participant ${p1.status} ${p1.isPlayer ? 'player-highlight' : ''}">
                            <span class="p-name">${p1.name}</span>
                            <span class="p-status">${p1.status === 'defeated' ? '❌ LOSS' : '✔️ WIN'}</span>
                        </div>
                        <div class="vs-label">VS</div>
                        <div class="match-participant ${p2.status} ${p2.isPlayer ? 'player-highlight' : ''}">
                            <span class="p-name">${p2.name}</span>
                            <span class="p-status">${p2.status === 'defeated' ? '❌ LOSS' : '✔️ WIN'}</span>
                        </div>
                    </div>
                `;
            }
            bracketHTML += `</div>`;
            if (actionLabel && onAction) {
                bracketHTML += `<button id="tournament-action-btn" class="btn-primary" style="margin-top:2.5rem">${actionLabel}</button>`;
            }
        }
        
        view.innerHTML = bracketHTML;
        
        const actionBtn = document.getElementById('tournament-action-btn');
        if (actionBtn && onAction) {
            actionBtn.addEventListener('click', onAction);
        }
    }

    function toggleProfileModal(show) {
        profileModal.style.display = show ? 'flex' : 'none';
    }

    function updateHP(target, current, max) {
        const bar = document.getElementById(`${target}-hp`);
        const text = document.getElementById(`${target}-hp-text`);
        const percent = Math.max(0, (current / max) * 100);
        
        bar.style.width = `${percent}%`;
        text.textContent = `${current}/${max} HP`;

        if (percent > 50) bar.style.background = 'linear-gradient(90deg, #22c55e, #4ade80)';
        else if (percent > 20) bar.style.background = 'linear-gradient(90deg, #eab308, #fde047)';
        else bar.style.background = 'linear-gradient(90deg, #ef4444, #f87171)';
    }

    function addLog(msg) {
        const log = document.getElementById('battle-log');
        const p = document.createElement('p');
        p.textContent = msg;
        log.prepend(p);
    }

    /**
     * Shows a message for loading or errors.
     */
    function showMessage(msg, isError = false) {
        listContainer.innerHTML = `
            <div class="message-container ${isError ? 'error' : 'loading'}" style="text-align:center; padding: 2rem;">
                <p style="font-size: 1.2rem; color: ${isError ? '#ef4444' : '#3b82f6'}">${msg}</p>
            </div>
        `;
    }

    /**
     * Renders player profile on the top bar.
     */
    function renderProfile(profile) {
        if (!profile) return;
        const profileBar = document.getElementById('player-profile-bar');
        profileBar.innerHTML = `
            <img src="${profile.avatar}" alt="Avatar">
            <span>${profile.name}</span>
        `;
    }

    /**
     * Updates pagination controls.
     */
    function renderPagination(offset, limit, total, onPageChange) {
        const prevBtn = document.getElementById('prev-btn');
        const nextBtn = document.getElementById('next-btn');
        const jumpInput = document.getElementById('jump-input');
        const totalPagesSpan = document.getElementById('total-pages');
        const paginationBar = document.getElementById('pagination-controls');

        const currentPage = Math.floor(offset / limit) + 1;
        const totalPages = Math.ceil(total / limit);

        jumpInput.value = currentPage;
        totalPagesSpan.textContent = `/ ${totalPages}`;

        prevBtn.disabled = offset === 0;
        nextBtn.disabled = offset + limit >= total;

        const newPrev = prevBtn.cloneNode(true);
        const newNext = nextBtn.cloneNode(true);
        const newJump = jumpInput.cloneNode(true);
        
        prevBtn.parentNode.replaceChild(newPrev, prevBtn);
        nextBtn.parentNode.replaceChild(newNext, nextBtn);
        jumpInput.parentNode.replaceChild(newJump, jumpInput);

        newPrev.addEventListener('click', () => onPageChange(offset - limit));
        newNext.addEventListener('click', () => onPageChange(offset + limit));
        
        const handleJump = () => {
            let targetPage = parseInt(newJump.value);
            if (isNaN(targetPage) || targetPage < 1) targetPage = 1;
            if (targetPage > totalPages) targetPage = totalPages;
            onPageChange((targetPage - 1) * limit);
        };

        newJump.addEventListener('change', handleJump);
        newJump.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') handleJump();
        });
        
        paginationBar.style.display = total <= limit ? 'none' : 'flex';
    }

    function toggleMoveModal(show) {
        const modal = document.getElementById('move-modal');
        modal.style.display = show ? 'flex' : 'none';
    }

    function renderMoveSelection(pokemon, allMoves, onConfirm) {
        document.getElementById('move-selection-pokemon-name').textContent = pokemon.name;
        const list = document.getElementById('move-selection-list');
        let confirmBtn = document.getElementById('confirm-moves-btn');
        
        // Clone to clear previous listeners
        const newConfirm = confirmBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirm, confirmBtn);
        confirmBtn = newConfirm; 
        
        list.innerHTML = '';
        let selected = [];

        allMoves.forEach(move => {
            if (!move.power) return; // Only damaging moves for now
            const card = document.createElement('div');
            card.className = 'selectable-move';
            card.innerHTML = `
                <strong>${move.name}</strong>
                <div class="move-meta">
                    <span class="type-badge type-${move.type.name}">${move.type.name}</span>
                    <span class="category-icon">${move.damage_class.name === 'physical' ? '⚔️' : '✨'}</span>
                </div>
                <span>PWR: ${move.power}</span>
            `;
            card.addEventListener('click', () => {
                if (card.classList.contains('selected')) {
                    card.classList.remove('selected');
                    selected = selected.filter(m => m.name !== move.name);
                } else if (selected.length < 4) {
                    card.classList.add('selected');
                    selected.push(move);
                }
                confirmBtn.disabled = selected.length !== 4;
                confirmBtn.textContent = `Confirm Selection (${selected.length}/4)`;
            });
            list.appendChild(card);
        });

        confirmBtn.addEventListener('click', () => {
            onConfirm(selected);
            toggleMoveModal(false);
        });

        toggleMoveModal(true);
    }

    function toggleMoveButtons(disabled) {
        const buttons = arenaContainer.querySelectorAll('.move-btn');
        buttons.forEach(btn => btn.disabled = disabled);
    }

    return {
        renderList,
        renderTeam,
        renderTurnBattle,
        renderBracket,
        toggleProfileModal,
        toggleMoveModal,
        renderMoveSelection,
        updateHP,
        addLog,
        renderPagination,
        showMessage,
        renderProfile,
        toggleMoveButtons
    };
})();
