// オセロゲーム メインロジック

class OthelloGame {
    constructor() {
        // ボード: 0=空, 1=黒, 2=白
        this.board = [];
        this.currentPlayer = 1; // 1=黒, 2=白
        this.gameMode = 'pvp';
        this.difficulty = 'normal';
        this.gameOver = false;
        this.ai = null;
        
        // 8方向
        this.directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],          [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];
        
        this.initElements();
        this.initEventListeners();
        this.initGame();
    }
    
    initElements() {
        this.boardEl = document.getElementById('board');
        this.blackCountEl = document.getElementById('blackCount');
        this.whiteCountEl = document.getElementById('whiteCount');
        this.turnTextEl = document.getElementById('turnText');
        this.messageEl = document.getElementById('message');
        this.gameModeEl = document.getElementById('gameMode');
        this.difficultyEl = document.getElementById('difficulty');
        this.difficultyGroupEl = document.getElementById('difficultyGroup');
        this.startBtn = document.getElementById('startBtn');
        this.restartBtn = document.getElementById('restartBtn');
    }
    
    initEventListeners() {
        this.gameModeEl.addEventListener('change', () => {
            this.difficultyGroupEl.classList.toggle('hidden', this.gameModeEl.value === 'pvp');
        });
        
        this.startBtn.addEventListener('click', () => this.startGame());
        this.restartBtn.addEventListener('click', () => this.startGame());
    }
    
    initGame() {
        // 8x8のボードを初期化
        this.board = Array(8).fill(null).map(() => Array(8).fill(0));
        
        // 初期配置
        this.board[3][3] = 2; // 白
        this.board[3][4] = 1; // 黒
        this.board[4][3] = 1; // 黒
        this.board[4][4] = 2; // 白
        
        this.currentPlayer = 1;
        this.gameOver = false;
        this.messageEl.textContent = '';
        this.messageEl.classList.remove('winner');
        this.restartBtn.classList.add('hidden');
        
        this.renderBoard();
        this.updateScore();
        this.updateTurnText();
        this.highlightValidMoves();
    }
    
    startGame() {
        this.gameMode = this.gameModeEl.value;
        this.difficulty = this.difficultyEl.value;
        
        if (this.gameMode === 'pvc') {
            this.ai = new OthelloAI(this.difficulty);
        } else {
            this.ai = null;
        }
        
        this.initGame();
    }
    
    renderBoard() {
        this.boardEl.innerHTML = '';
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                const cell = document.createElement('div');
                cell.className = 'cell';
                cell.dataset.row = row;
                cell.dataset.col = col;
                
                if (this.board[row][col] !== 0) {
                    const stone = document.createElement('div');
                    stone.className = `stone ${this.board[row][col] === 1 ? 'black' : 'white'}`;
                    cell.appendChild(stone);
                }
                
                cell.addEventListener('click', () => this.handleCellClick(row, col));
                this.boardEl.appendChild(cell);
            }
        }
    }
    
    handleCellClick(row, col) {
        if (this.gameOver) return;
        if (this.gameMode === 'pvc' && this.currentPlayer === 2) return; // CPUの番
        
        if (this.isValidMove(row, col, this.currentPlayer)) {
            this.makeMove(row, col, this.currentPlayer);
        }
    }
    
    isValidMove(row, col, player) {
        if (this.board[row][col] !== 0) return false;
        
        for (const [dr, dc] of this.directions) {
            if (this.canFlipInDirection(row, col, dr, dc, player)) {
                return true;
            }
        }
        return false;
    }
    
    canFlipInDirection(row, col, dr, dc, player) {
        const opponent = player === 1 ? 2 : 1;
        let r = row + dr;
        let c = col + dc;
        let foundOpponent = false;
        
        while (r >= 0 && r < 8 && c >= 0 && c < 8) {
            if (this.board[r][c] === opponent) {
                foundOpponent = true;
            } else if (this.board[r][c] === player) {
                return foundOpponent;
            } else {
                return false;
            }
            r += dr;
            c += dc;
        }
        return false;
    }
    
    getFlippableStones(row, col, player) {
        const stones = [];
        
        for (const [dr, dc] of this.directions) {
            const flipped = this.getFlippableStonesInDirection(row, col, dr, dc, player);
            stones.push(...flipped);
        }
        return stones;
    }
    
    getFlippableStonesInDirection(row, col, dr, dc, player) {
        const opponent = player === 1 ? 2 : 1;
        const stones = [];
        let r = row + dr;
        let c = col + dc;
        
        while (r >= 0 && r < 8 && c >= 0 && c < 8) {
            if (this.board[r][c] === opponent) {
                stones.push([r, c]);
            } else if (this.board[r][c] === player) {
                return stones;
            } else {
                return [];
            }
            r += dr;
            c += dc;
        }
        return [];
    }
    
    makeMove(row, col, player) {
        const flippable = this.getFlippableStones(row, col, player);
        
        // 石を置く
        this.board[row][col] = player;
        
        // 石をひっくり返す
        for (const [r, c] of flippable) {
            this.board[r][c] = player;
        }
        
        this.renderBoard();
        this.animateFlip(flippable);
        this.updateScore();
        
        // ターン交代
        this.switchTurn();
    }
    
    animateFlip(stones) {
        for (const [r, c] of stones) {
            const cell = this.boardEl.querySelector(`[data-row="${r}"][data-col="${c}"]`);
            const stone = cell.querySelector('.stone');
            if (stone) {
                stone.classList.add('flipping');
                setTimeout(() => stone.classList.remove('flipping'), 500);
            }
        }
    }
    
    switchTurn() {
        const opponent = this.currentPlayer === 1 ? 2 : 1;
        
        // 相手が打てるか確認
        if (this.hasValidMoves(opponent)) {
            this.currentPlayer = opponent;
            this.updateTurnText();
            this.highlightValidMoves();
            
            // CPUの番なら自動でプレイ
            if (this.gameMode === 'pvc' && this.currentPlayer === 2) {
                setTimeout(() => this.cpuMove(), 500);
            }
        } else if (this.hasValidMoves(this.currentPlayer)) {
            // 相手がパス、自分が続行
            this.showMessage(`${opponent === 1 ? '黒' : '白'}はパス`);
            this.highlightValidMoves();
            
            if (this.gameMode === 'pvc' && this.currentPlayer === 2) {
                setTimeout(() => this.cpuMove(), 500);
            }
        } else {
            // 両者打てない → ゲーム終了
            this.endGame();
        }
    }
    
    hasValidMoves(player) {
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.isValidMove(row, col, player)) {
                    return true;
                }
            }
        }
        return false;
    }
    
    getValidMoves(player) {
        const moves = [];
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.isValidMove(row, col, player)) {
                    moves.push([row, col]);
                }
            }
        }
        return moves;
    }
    
    highlightValidMoves() {
        const cells = this.boardEl.querySelectorAll('.cell');
        cells.forEach(cell => cell.classList.remove('valid-move'));
        
        // CPUの番はハイライトしない
        if (this.gameMode === 'pvc' && this.currentPlayer === 2) return;
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.isValidMove(row, col, this.currentPlayer)) {
                    const cell = this.boardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                    cell.classList.add('valid-move');
                }
            }
        }
    }
    
    cpuMove() {
        if (this.gameOver) return;
        
        const move = this.ai.getBestMove(this.board, this.currentPlayer, this);
        if (move) {
            this.makeMove(move[0], move[1], this.currentPlayer);
        }
    }
    
    updateScore() {
        let black = 0, white = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.board[row][col] === 1) black++;
                else if (this.board[row][col] === 2) white++;
            }
        }
        this.blackCountEl.textContent = black;
        this.whiteCountEl.textContent = white;
    }
    
    updateTurnText() {
        const playerName = this.currentPlayer === 1 ? '黒' : '白';
        const suffix = this.gameMode === 'pvc' && this.currentPlayer === 2 ? ' (CPU)' : '';
        this.turnTextEl.textContent = `${playerName}${suffix}の番`;
    }
    
    showMessage(text) {
        this.messageEl.textContent = text;
        setTimeout(() => {
            if (!this.gameOver) {
                this.messageEl.textContent = '';
            }
        }, 1500);
    }
    
    endGame() {
        this.gameOver = true;
        
        let black = 0, white = 0;
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (this.board[row][col] === 1) black++;
                else if (this.board[row][col] === 2) white++;
            }
        }
        
        let result;
        if (black > white) {
            result = `黒の勝ち！ (${black} - ${white})`;
        } else if (white > black) {
            result = `白の勝ち！ (${white} - ${black})`;
        } else {
            result = `引き分け！ (${black} - ${white})`;
        }
        
        this.messageEl.textContent = result;
        this.messageEl.classList.add('winner');
        this.turnTextEl.textContent = 'ゲーム終了';
        this.restartBtn.classList.remove('hidden');
    }
    
    // AIから使用するためのボードコピー
    copyBoard() {
        return this.board.map(row => [...row]);
    }
}

// ゲーム開始
const game = new OthelloGame();
