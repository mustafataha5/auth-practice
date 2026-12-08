import {
  ChangeDetectionStrategy,
  Component,
  input,
} from '@angular/core';

import { IconName } from '../../models/icon.model';

@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  styleUrl: './icon.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input<number>(24);
  readonly strokeWidth = input<number>(2);
}