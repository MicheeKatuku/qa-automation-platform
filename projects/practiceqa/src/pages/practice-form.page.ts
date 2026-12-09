import type { Locator } from '@playwright/test';
import { step } from '@qa/core';
import { SitePage } from './site-page';

export type Gender = 'male' | 'female' | 'other';
export type Hobby = 'reading' | 'music' | 'sports';

export interface StudentRegistration {
  firstName: string;
  lastName: string;
  email?: string | undefined;
  gender: Gender;
  mobile: string;
  dateOfBirth?: string | undefined;
  subjects?: string[] | undefined;
  hobbies?: Hobby[] | undefined;
  picture?: string | undefined;
  address?: string | undefined;
  state?: string | undefined;
  city?: string | undefined;
}

/** Page « Practice Form » (inscription d'un étudiant) — /forms/practice-form */
export class PracticeFormPage extends SitePage {
  protected readonly path = '/forms/practice-form';

  readonly firstName = this.testId('first-name');
  readonly lastName = this.testId('last-name');
  readonly email = this.testId('user-email');
  readonly mobile = this.testId('mobile');
  readonly dateOfBirth = this.testId('dob');
  readonly subjectsInput = this.testId('subjects-input');
  readonly pictureUpload = this.testId('picture-upload');
  readonly address = this.testId('current-address');
  readonly stateSelect = this.testId('state-select');
  readonly citySelect = this.testId('city-select');
  readonly submitButton = this.testId('submit-practice-form');
  readonly summary = this.testId('form-summary');

  protected override async waitUntilReady(): Promise<void> {
    await this.submitButton.waitFor({ state: 'visible' });
    await this.waitUntilInteractive();
  }

  gender(value: Gender): Locator {
    return this.testId(`gender-${value}`);
  }

  hobby(value: Hobby): Locator {
    return this.testId(`hobby-${value}`);
  }

  /** Valeur affichée dans le récapitulatif pour un libellé (« Name », « Email »…). */
  summaryValue(label: string): Locator {
    return this.summary.locator(`dt:text-is("${label}") + dd`);
  }

  @step('Renseigner le formulaire pour « {0.firstName} {0.lastName} »')
  async fill(student: StudentRegistration): Promise<void> {
    await this.firstName.fill(student.firstName);
    await this.lastName.fill(student.lastName);
    if (student.email !== undefined) await this.email.fill(student.email);
    await this.gender(student.gender).check();
    await this.mobile.fill(student.mobile);
    if (student.dateOfBirth) await this.dateOfBirth.fill(student.dateOfBirth);
    for (const subject of student.subjects ?? []) await this.addSubject(subject);
    for (const hobby of student.hobbies ?? []) await this.hobby(hobby).check();
    if (student.picture) await this.pictureUpload.setInputFiles(student.picture);
    if (student.address) await this.address.fill(student.address);
    if (student.state) await this.selectStateAndCity(student.state, student.city);
  }

  @step('Ajouter la matière « {0} »')
  async addSubject(subject: string): Promise<void> {
    await this.subjectsInput.fill(subject.slice(0, 3));
    await this.testId(`subject-option-${subject.toLowerCase().replace(/\s+/g, '-')}`).click();
  }

  @step('Choisir l’état « {0} » puis la ville « {1} »')
  async selectStateAndCity(state: string, city?: string): Promise<void> {
    await this.stateSelect.selectOption(state);
    if (city) await this.citySelect.selectOption(city);
  }

  @step('Cliquer sur « Submit »')
  async submit(): Promise<void> {
    await this.submitButton.click();
  }

  /** Indique si le navigateur considère le champ comme invalide (contrainte HTML5). */
  async isInvalid(field: Locator): Promise<boolean> {
    return field.evaluate((element) => !(element as HTMLInputElement).validity.valid);
  }
}
