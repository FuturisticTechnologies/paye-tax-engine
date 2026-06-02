import { Pipe, PipeTransform } from '@angular/core';

/** Human label for a PAYE tax basis: cumulative vs week 1 / month 1 (non cumulative). */
@Pipe({ name: 'basisLabel', standalone: true })
export class BasisLabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return value === 'non_cumulative' ? 'W1/M1' : 'Cumulative';
  }
}
