    /// <reference types="jest" />
    import { roleHomePath, roleLabel, roleLoginPath } from './auth';

    describe('fungsi role', () => {
    it('admin diarahkan ke /admin', () => {
        expect(roleHomePath('super_admin')).toBe('/admin');
    });

    it('label petugas adalah Petugas', () => {
        expect(roleLabel('petugas')).toBe('Petugas');
    });

    it('pelapor login lewat /login', () => {
        expect(roleLoginPath('pelapor')).toBe('/login');
    });
    });