export interface FriendshipProps {
  id?: number;
  requesterId: number;
  receiverId: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: Date;
  updatedAt?: Date;
}

export class Friendship {
  private props: FriendshipProps;

  constructor(props: FriendshipProps) {
    this.props = props;
  }

  public get id(): number | undefined {
    return this.props.id;
  }

  public get requesterId(): number {
    return this.props.requesterId;
  }

  public get receiverId(): number {
    return this.props.receiverId;
  }

  public get status(): 'pending' | 'accepted' | 'declined' {
    return this.props.status;
  }

  public set status(status: 'pending' | 'accepted' | 'declined') {
    this.props.status = status;
  }

  public get createdAt(): Date | undefined {
    return this.props.createdAt;
  }

  public get updatedAt(): Date | undefined {
    return this.props.updatedAt;
  }

  public accept(): void {
    this.props.status = 'accepted';
  }

  public decline(): void {
    this.props.status = 'declined';
  }

  public isPending(): boolean {
    return this.props.status === 'pending';
  }

  public isAccepted(): boolean {
    return this.props.status === 'accepted';
  }

  public isDeclined(): boolean {
    return this.props.status === 'declined';
  }
}