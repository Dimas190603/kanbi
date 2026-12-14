import { describe, it, expect, vi } from 'vitest';
import CommandManager from '../../src/core/CommandManager';
import Command from '../../src/core/Command';

const makeCommand = () => ({ execute: vi.fn(), undo: vi.fn() });

describe('CommandManager', () => {
  it('Awalnya tidak bisa undo maupun redo', () => {
    const manager = new CommandManager();
    expect(manager.canUndo()).toBe(false);
    expect(manager.canRedo()).toBe(false);
  });

  it('Bisa undo setelah execute, bisa redo setelah undo', () => {
    const manager = new CommandManager();
    manager.execute(makeCommand());
    expect(manager.canUndo()).toBe(true);
    expect(manager.canRedo()).toBe(false);

    manager.undo();
    expect(manager.canUndo()).toBe(false);
    expect(manager.canRedo()).toBe(true);
  });

  it('Execute baru mengosongkan redoStack', () => {
    const manager = new CommandManager();
    manager.execute(makeCommand());
    manager.undo();
    manager.execute(makeCommand());
    expect(manager.canRedo()).toBe(false);
  });

  it('Listener melihat stack yang SUDAH diperbarui', () => {
    const manager = new CommandManager();
    let canUndoSeen = null;
    manager.subscribe(() => {
      canUndoSeen = manager.canUndo();
    });
    manager.execute(makeCommand());
    expect(canUndoSeen).toBe(true);
  });

  it('Berhenti dipanggil setelah unsubscribe', () => {
    const manager = new CommandManager();
    const listener = vi.fn();
    const unsubscribe = manager.subscribe(listener);
    unsubscribe();
    manager.execute(makeCommand());
    expect(listener).not.toHaveBeenCalled();
  });

  it('undo yang melempar error membiarkan command tetap di undoStack', () => {
    const manager = new CommandManager();
    const command = {
      execute: vi.fn(),
      undo: vi.fn(() => {
        throw new Error('Failed');
      }),
    };

    manager.execute(command);

    expect(() => manager.undo()).toThrow('Failed');

    expect(manager.canUndo()).toBe(true);
    expect(manager.canRedo()).toBe(false);
  });

  it('redo yang melempar error membiarkan command tetap di redoStack', () => {
    const manager = new CommandManager();
    let calls = 0;
    const command = {
      execute: vi.fn(() => {
        calls += 1;
        if (calls > 1) throw new Error('Failed');
      }),
      undo: vi.fn(),
    };

    manager.execute(command);
    manager.undo();

    expect(() => manager.redo()).toThrow('Failed');

    expect(manager.canRedo()).toBe(true);
    expect(manager.canUndo()).toBe(false);
  });

  it('listener tidak dipanggil kalau undo gagal', () => {
    const manager = new CommandManager();
    manager.execute({
      execute: vi.fn(),
      undo: () => {
        throw new Error('Failed');
      },
    });

    const listener = vi.fn();
    manager.subscribe(listener);

    expect(() => manager.undo()).toThrow();

    expect(listener).not.toHaveBeenCalled();
  });
});
