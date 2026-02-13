// オセロAI ロジック

class OthelloAI {
    constructor(difficulty) {
        this.difficulty = difficulty;
        
        // 位置評価テーブル（角が最高、角の隣が最低）
        this.positionWeights = [
            [100, -20,  10,   5,   5,  10, -20, 100],
            [-20, -50,  -2,  -2,  -2,  -2, -50, -20],
            [ 10,  -2,   1,   1,   1,   1,  -2,  10],
            [  5,  -2,   1,   0,   0,   1,  -2,   5],
            [  5,  -2,   1,   0,   0,   1,  -2,   5],
            [ 10,  -2,   1,   1,   1,   1,  -2,  10],
            [-20, -50,  -2,  -2,  -2,  -2, -50, -20],
            [100, -20,  10,   5,   5,  10, -20, 100]
        ];
    }
    
    getBestMove(board, player, game) {
        const validMoves = game.getValidMoves(player);
        if (validMoves.length === 0) return null;
        
        switch (this.difficulty) {
            case 'easy':
                return this.getRandomMove(validMoves);
            case 'normal':
                return this.getGreedyMove(board, validMoves, player, game);
            case 'hard':
                return this.getMinimaxMove(board, player, game);
            default:
                return this.getRandomMove(validMoves);
        }
    }
    
    // Easy: ランダムに選ぶ
    getRandomMove(validMoves) {
        const index = Math.floor(Math.random() * validMoves.length);
        return validMoves[index];
    }
    
    // Normal: 位置評価 + 取れる石の数
    getGreedyMove(board, validMoves, player, game) {
        let bestMove = validMoves[0];
        let bestScore = -Infinity;
        
        for (const [row, col] of validMoves) {
            // 位置の評価
            let score = this.positionWeights[row][col];
            
            // 取れる石の数
            const flippable = game.getFlippableStones(row, col, player);
            score += flippable.length * 2;
            
            // 角を取れる場合は大幅ボーナス
            if (this.isCorner(row, col)) {
                score += 50;
            }
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = [row, col];
            }
        }
        
        return bestMove;
    }
    
    // Hard: ミニマックス法 + α-β枝刈り
    getMinimaxMove(board, player, game) {
        const depth = 5; // 探索深度
        let bestMove = null;
        let bestScore = -Infinity;
        const alpha = -Infinity;
        const beta = Infinity;
        
        const validMoves = game.getValidMoves(player);
        
        // 手を評価順にソート（枝刈り効率化）
        validMoves.sort((a, b) => {
            return this.positionWeights[b[0]][b[1]] - this.positionWeights[a[0]][a[1]];
        });
        
        for (const [row, col] of validMoves) {
            const newBoard = this.simulateMove(board, row, col, player, game);
            const score = this.minimax(newBoard, depth - 1, alpha, beta, false, player, game);
            
            if (score > bestScore) {
                bestScore = score;
                bestMove = [row, col];
            }
        }
        
        return bestMove;
    }
    
    minimax(board, depth, alpha, beta, isMaximizing, aiPlayer, game) {
        const opponent = aiPlayer === 1 ? 2 : 1;
        const currentPlayer = isMaximizing ? aiPlayer : opponent;
        
        // 終了条件
        if (depth === 0) {
            return this.evaluateBoard(board, aiPlayer);
        }
        
        const validMoves = this.getValidMovesForBoard(board, currentPlayer, game);
        
        // パスの場合
        if (validMoves.length === 0) {
            const opponentMoves = this.getValidMovesForBoard(board, currentPlayer === 1 ? 2 : 1, game);
            if (opponentMoves.length === 0) {
                // ゲーム終了
                return this.evaluateFinalScore(board, aiPlayer);
            }
            // パスして相手の番
            return this.minimax(board, depth - 1, alpha, beta, !isMaximizing, aiPlayer, game);
        }
        
        if (isMaximizing) {
            let maxEval = -Infinity;
            for (const [row, col] of validMoves) {
                const newBoard = this.simulateMove(board, row, col, currentPlayer, game);
                const evalScore = this.minimax(newBoard, depth - 1, alpha, beta, false, aiPlayer, game);
                maxEval = Math.max(maxEval, evalScore);
                alpha = Math.max(alpha, evalScore);
                if (beta <= alpha) break; // β枝刈り
            }
            return maxEval;
        } else {
            let minEval = Infinity;
            for (const [row, col] of validMoves) {
                const newBoard = this.simulateMove(board, row, col, currentPlayer, game);
                const evalScore = this.minimax(newBoard, depth - 1, alpha, beta, true, aiPlayer, game);
                minEval = Math.min(minEval, evalScore);
                beta = Math.min(beta, evalScore);
                if (beta <= alpha) break; // α枝刈り
            }
            return minEval;
        }
    }
    
    // ボード評価関数
    evaluateBoard(board, player) {
        const opponent = player === 1 ? 2 : 1;
        let score = 0;
        
        // 位置評価
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (board[row][col] === player) {
                    score += this.positionWeights[row][col];
                } else if (board[row][col] === opponent) {
                    score -= this.positionWeights[row][col];
                }
            }
        }
        
        // 確定石（角から連続する石）のボーナス
        score += this.countStableDiscs(board, player) * 10;
        score -= this.countStableDiscs(board, opponent) * 10;
        
        // 着手可能数の差
        const playerMoves = this.countValidMoves(board, player);
        const opponentMoves = this.countValidMoves(board, opponent);
        score += (playerMoves - opponentMoves) * 5;
        
        return score;
    }
    
    // 最終スコア評価（ゲーム終了時）
    evaluateFinalScore(board, player) {
        const opponent = player === 1 ? 2 : 1;
        let playerCount = 0, opponentCount = 0;
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (board[row][col] === player) playerCount++;
                else if (board[row][col] === opponent) opponentCount++;
            }
        }
        
        if (playerCount > opponentCount) return 10000 + (playerCount - opponentCount);
        if (playerCount < opponentCount) return -10000 - (opponentCount - playerCount);
        return 0;
    }
    
    // 手をシミュレート
    simulateMove(board, row, col, player, game) {
        const newBoard = board.map(r => [...r]);
        newBoard[row][col] = player;
        
        const opponent = player === 1 ? 2 : 1;
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],          [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];
        
        for (const [dr, dc] of directions) {
            const toFlip = [];
            let r = row + dr;
            let c = col + dc;
            
            while (r >= 0 && r < 8 && c >= 0 && c < 8 && newBoard[r][c] === opponent) {
                toFlip.push([r, c]);
                r += dr;
                c += dc;
            }
            
            if (r >= 0 && r < 8 && c >= 0 && c < 8 && newBoard[r][c] === player && toFlip.length > 0) {
                for (const [fr, fc] of toFlip) {
                    newBoard[fr][fc] = player;
                }
            }
        }
        
        return newBoard;
    }
    
    // ボード上での有効手を取得
    getValidMovesForBoard(board, player, game) {
        const moves = [];
        const opponent = player === 1 ? 2 : 1;
        const directions = [
            [-1, -1], [-1, 0], [-1, 1],
            [0, -1],          [0, 1],
            [1, -1],  [1, 0],  [1, 1]
        ];
        
        for (let row = 0; row < 8; row++) {
            for (let col = 0; col < 8; col++) {
                if (board[row][col] !== 0) continue;
                
                let valid = false;
                for (const [dr, dc] of directions) {
                    let r = row + dr;
                    let c = col + dc;
                    let foundOpponent = false;
                    
                    while (r >= 0 && r < 8 && c >= 0 && c < 8) {
                        if (board[r][c] === opponent) {
                            foundOpponent = true;
                        } else if (board[r][c] === player) {
                            if (foundOpponent) valid = true;
                            break;
                        } else {
                            break;
                        }
                        r += dr;
                        c += dc;
                    }
                    if (valid) break;
                }
                
                if (valid) moves.push([row, col]);
            }
        }
        return moves;
    }
    
    // 有効手の数をカウント
    countValidMoves(board, player) {
        return this.getValidMovesForBoard(board, player, null).length;
    }
    
    // 確定石のカウント（簡易版：角のみ）
    countStableDiscs(board, player) {
        let count = 0;
        const corners = [[0, 0], [0, 7], [7, 0], [7, 7]];
        
        for (const [r, c] of corners) {
            if (board[r][c] === player) count++;
        }
        return count;
    }
    
    isCorner(row, col) {
        return (row === 0 || row === 7) && (col === 0 || col === 7);
    }
}
