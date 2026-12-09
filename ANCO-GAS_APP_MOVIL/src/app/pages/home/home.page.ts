import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { 
  IonContent, 
  IonText, 
  IonCard, 
  IonCardContent, 
  IonIcon 
} from '@ionic/angular/standalone';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    IonContent,
    IonText,
    IonCard,
    IonCardContent,
    IonIcon
  ]
})
export class HomePage implements OnInit {

  constructor() { }

  ngOnInit() { }
}