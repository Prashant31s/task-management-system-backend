import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryColumn, Relation } from "typeorm";
import { User } from "./User.js";

@Entity("refresh_tokens")
export class RefreshToken {
  @PrimaryColumn({ type: "text" })
  id!: string;

  @Column({ type: "text" })
  tokenHash!: string;

  @Column({ type: "datetime" })
  expiresAt!: Date;

  @Column({ type: "datetime", nullable: true })
  revokedAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => User, (user) => user.refreshTokens, { onDelete: "CASCADE" })
  user!: Relation<User>;
}
