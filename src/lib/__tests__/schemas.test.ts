import {
  resetPasswordSchema,
  signupSchema,
  updateProfileSchema,
} from '@/lib/schemas'

describe('Auth and profile schemas', () => {
  it('validates signup payloads', () => {
    expect(
      signupSchema.safeParse({
        fullName: 'Chi Akomas',
        email: 'chi@example.com',
        password: 'password123',
      }).success
    ).toBe(true)

    expect(
      signupSchema.safeParse({
        fullName: 'C',
        email: 'bad-email',
        password: '123',
      }).success
    ).toBe(false)
  })

  it('requires matching passwords on reset', () => {
    expect(
      resetPasswordSchema.safeParse({
        password: 'password123',
        confirmPassword: 'password123',
      }).success
    ).toBe(true)

    expect(
      resetPasswordSchema.safeParse({
        password: 'password123',
        confirmPassword: 'different123',
      }).success
    ).toBe(false)
  })

  it('validates username format in profile updates', () => {
    expect(
      updateProfileSchema.safeParse({
        fullName: 'Chi Akomas',
        username: 'chi_akomas_1',
        bio: 'Writer and educator.',
      }).success
    ).toBe(true)

    expect(
      updateProfileSchema.safeParse({
        fullName: 'Chi Akomas',
        username: 'invalid space!',
      }).success
    ).toBe(false)
  })
})
