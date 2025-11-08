'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

// 테트리스 블록 모양 정의
const TETROMINOS = {
    I: {
        shape: [[1, 1, 1, 1]],
        color: 'bg-cyan-500'
    },
    O: {
        shape: [
            [1, 1],
            [1, 1]
        ],
        color: 'bg-yellow-500'
    },
    T: {
        shape: [
            [0, 1, 0],
            [1, 1, 1]
        ],
        color: 'bg-purple-500'
    },
    S: {
        shape: [
            [0, 1, 1],
            [1, 1, 0]
        ],
        color: 'bg-green-500'
    },
    Z: {
        shape: [
            [1, 1, 0],
            [0, 1, 1]
        ],
        color: 'bg-red-500'
    },
    J: {
        shape: [
            [1, 0, 0],
            [1, 1, 1]
        ],
        color: 'bg-blue-500'
    },
    L: {
        shape: [
            [0, 0, 1],
            [1, 1, 1]
        ],
        color: 'bg-orange-500'
    }
};

const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const EMPTY_CELL = { filled: false, color: '' };

type Cell = {
    filled: boolean;
    color: string;
};

type Board = Cell[][];

type Tetromino = {
    shape: number[][];
    color: string;
};

type Position = {
    x: number;
    y: number;
};

const createEmptyBoard = (): Board => {
    return Array.from({ length: BOARD_HEIGHT }, () =>
        Array.from({ length: BOARD_WIDTH }, () => ({ ...EMPTY_CELL }))
    );
};

const getRandomTetromino = (): Tetromino => {
    const keys = Object.keys(TETROMINOS) as Array<keyof typeof TETROMINOS>;
    const randomKey = keys[Math.floor(Math.random() * keys.length)];
    return TETROMINOS[randomKey];
};

const Tetris: React.FC = () => {
    const [board, setBoard] = useState<Board>(createEmptyBoard());
    const [currentPiece, setCurrentPiece] = useState<Tetromino>(getRandomTetromino());
    const [position, setPosition] = useState<Position>({ x: 3, y: 0 });
    const [score, setScore] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [level, setLevel] = useState(1);
    const gameLoopRef = useRef<NodeJS.Timeout | null>(null);

    // 블록 회전
    const rotatePiece = (piece: number[][]): number[][] => {
        const rotated = piece[0].map((_, i) =>
            piece.map(row => row[i]).reverse()
        );
        return rotated;
    };

    // 충돌 감지
    const checkCollision = useCallback(
        (piece: number[][], pos: Position, currentBoard: Board): boolean => {
            for (let y = 0; y < piece.length; y++) {
                for (let x = 0; x < piece[y].length; x++) {
                    if (piece[y][x]) {
                        const newX = pos.x + x;
                        const newY = pos.y + y;

                        if (
                            newX < 0 ||
                            newX >= BOARD_WIDTH ||
                            newY >= BOARD_HEIGHT
                        ) {
                            return true;
                        }

                        if (newY >= 0 && currentBoard[newY][newX].filled) {
                            return true;
                        }
                    }
                }
            }
            return false;
        },
        []
    );

    // 블록을 보드에 병합
    const mergePieceToBoard = useCallback(
        (piece: Tetromino, pos: Position, currentBoard: Board): Board => {
            const newBoard = currentBoard.map(row => [...row]);
            piece.shape.forEach((row, y) => {
                row.forEach((cell, x) => {
                    if (cell) {
                        const boardY = pos.y + y;
                        const boardX = pos.x + x;
                        if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
                            newBoard[boardY][boardX] = { filled: true, color: piece.color };
                        }
                    }
                });
            });
            return newBoard;
        },
        []
    );

    // 완성된 줄 제거
    const clearLines = useCallback((currentBoard: Board): { newBoard: Board; linesCleared: number } => {
        let linesCleared = 0;
        const newBoard = currentBoard.filter(row => {
            if (row.every(cell => cell.filled)) {
                linesCleared++;
                return false;
            }
            return true;
        });

        while (newBoard.length < BOARD_HEIGHT) {
            newBoard.unshift(Array.from({ length: BOARD_WIDTH }, () => ({ ...EMPTY_CELL })));
        }

        return { newBoard, linesCleared };
    }, []);

    // 블록 아래로 이동
    const moveDown = useCallback(() => {
        if (gameOver || isPaused) return;

        const newPos = { ...position, y: position.y + 1 };
        if (!checkCollision(currentPiece.shape, newPos, board)) {
            setPosition(newPos);
        } else {
            const mergedBoard = mergePieceToBoard(currentPiece, position, board);
            const { newBoard, linesCleared } = clearLines(mergedBoard);

            setBoard(newBoard);
            setScore(prev => prev + linesCleared * 100 * level);

            if (linesCleared > 0 && score > 0 && score % 500 === 0) {
                setLevel(prev => prev + 1);
            }

            const newPiece = getRandomTetromino();
            const newPos = { x: 3, y: 0 };

            if (checkCollision(newPiece.shape, newPos, newBoard)) {
                setGameOver(true);
            } else {
                setCurrentPiece(newPiece);
                setPosition(newPos);
            }
        }
    }, [board, currentPiece, position, checkCollision, mergePieceToBoard, clearLines, gameOver, isPaused, level, score]);

    // 블록 좌우 이동
    const moveHorizontal = useCallback(
        (direction: number) => {
            if (gameOver || isPaused) return;
            const newPos = { ...position, x: position.x + direction };
            if (!checkCollision(currentPiece.shape, newPos, board)) {
                setPosition(newPos);
            }
        },
        [board, currentPiece, position, checkCollision, gameOver, isPaused]
    );

    // 블록 회전
    const handleRotate = useCallback(() => {
        if (gameOver || isPaused) return;
        const rotated = rotatePiece(currentPiece.shape);
        if (!checkCollision(rotated, position, board)) {
            setCurrentPiece({ ...currentPiece, shape: rotated });
        }
    }, [board, currentPiece, position, checkCollision, gameOver, isPaused]);

    // 하드 드롭 (빠른 낙하)
    const hardDrop = useCallback(() => {
        if (gameOver || isPaused) return;
        let newPos = { ...position };
        while (!checkCollision(currentPiece.shape, { ...newPos, y: newPos.y + 1 }, board)) {
            newPos.y += 1;
        }
        setPosition(newPos);
        moveDown();
    }, [board, currentPiece, position, checkCollision, moveDown, gameOver, isPaused]);

    // 키보드 컨트롤
    useEffect(() => {
        const handleKeyPress = (e: KeyboardEvent) => {
            if (gameOver) return;

            switch (e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    moveHorizontal(-1);
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    moveHorizontal(1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    moveDown();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    handleRotate();
                    break;
                case ' ':
                    e.preventDefault();
                    hardDrop();
                    break;
                case 'p':
                case 'P':
                    e.preventDefault();
                    setIsPaused(prev => !prev);
                    break;
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => window.removeEventListener('keydown', handleKeyPress);
    }, [moveHorizontal, moveDown, handleRotate, hardDrop, gameOver]);

    // 게임 루프
    useEffect(() => {
        if (gameOver || isPaused) {
            if (gameLoopRef.current) {
                clearInterval(gameLoopRef.current);
            }
            return;
        }

        const speed = Math.max(100, 1000 - (level - 1) * 100);
        gameLoopRef.current = setInterval(() => {
            moveDown();
        }, speed);

        return () => {
            if (gameLoopRef.current) {
                clearInterval(gameLoopRef.current);
            }
        };
    }, [moveDown, gameOver, isPaused, level]);

    // 게임 재시작
    const resetGame = () => {
        setBoard(createEmptyBoard());
        setCurrentPiece(getRandomTetromino());
        setPosition({ x: 3, y: 0 });
        setScore(0);
        setLevel(1);
        setGameOver(false);
        setIsPaused(false);
    };

    // 현재 블록을 보드에 그리기
    const renderBoard = () => {
        const displayBoard = board.map(row => row.map(cell => ({ ...cell })));

        currentPiece.shape.forEach((row, y) => {
            row.forEach((cell, x) => {
                if (cell) {
                    const boardY = position.y + y;
                    const boardX = position.x + x;
                    if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
                        displayBoard[boardY][boardX] = { filled: true, color: currentPiece.color };
                    }
                }
            });
        });

        return displayBoard;
    };

    const displayBoard = renderBoard();

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-900 p-4">
            <div className="mb-8 text-center">
                <h1 className="text-4xl font-bold text-white mb-2">테트리스</h1>
                <div className="text-white space-y-1">
                    <p className="text-xl">점수: {score}</p>
                    <p className="text-lg">레벨: {level}</p>
                </div>
            </div>

            <div className="flex gap-8 items-start">
                {/* 게임 보드 */}
                <div className="bg-gray-800 p-2 rounded-lg shadow-2xl">
                    <div className="grid gap-[1px]" style={{ gridTemplateColumns: `repeat(${BOARD_WIDTH}, 1.5rem)` }}>
                        {displayBoard.map((row, y) =>
                            row.map((cell, x) => (
                                <div
                                    key={`${y}-${x}`}
                                    className={`w-6 h-6 border border-gray-700 ${
                                        cell.filled ? cell.color : 'bg-gray-900'
                                    }`}
                                />
                            ))
                        )}
                    </div>
                </div>

                {/* 게임 정보 */}
                <div className="text-white space-y-4">
                    <div className="bg-gray-800 p-4 rounded-lg">
                        <h3 className="font-bold mb-2">조작법</h3>
                        <ul className="text-sm space-y-1">
                            <li>← → : 좌우 이동</li>
                            <li>↑ : 회전</li>
                            <li>↓ : 빠르게 내리기</li>
                            <li>스페이스 : 즉시 낙하</li>
                            <li>P : 일시정지</li>
                        </ul>
                    </div>

                    <button
                        onClick={resetGame}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded transition-colors"
                    >
                        새 게임
                    </button>

                    {gameOver && (
                        <div className="bg-red-600 p-4 rounded-lg text-center">
                            <p className="font-bold text-lg">게임 오버!</p>
                            <p className="text-sm mt-1">최종 점수: {score}</p>
                        </div>
                    )}

                    {isPaused && !gameOver && (
                        <div className="bg-yellow-600 p-4 rounded-lg text-center">
                            <p className="font-bold">일시정지</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Tetris;
