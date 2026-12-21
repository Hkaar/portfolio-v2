import type { ReactNode } from 'react';
import { Document, Link, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ResumeModel } from '../resume/model.ts';

// A4 page, built-in Helvetica. Colors are fixed (black on white) to match the print view.
const styles = StyleSheet.create({
	page: { padding: 42, fontFamily: 'Helvetica', fontSize: 10, color: '#111', lineHeight: 1.4 },
	name: {
		fontSize: 30,
		lineHeight: 1.1,
		fontFamily: 'Helvetica-Bold',
		letterSpacing: -0.6,
		marginBottom: 6,
	},
	title: { fontSize: 13, color: '#444', marginBottom: 8 },
	contact: { fontSize: 9, color: '#444', flexDirection: 'row', gap: 14, flexWrap: 'wrap' },
	link: { color: '#111', textDecoration: 'none' },
	section: {
		flexDirection: 'row',
		marginTop: 16,
		paddingTop: 10,
		borderTopWidth: 0.5,
		borderTopColor: '#bbb',
	},
	heading: { width: 110, fontSize: 11, fontFamily: 'Helvetica-Bold' },
	body: { flex: 1 },
	year: { width: 40, fontSize: 11, color: '#555' },
	entry: { marginBottom: 7 },
	row: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
	bold: { fontFamily: 'Helvetica-Bold' },
	muted: { color: '#555' },
	bullet: { flexDirection: 'row', gap: 4, marginTop: 2 },
});

export type ResumeDocumentProps = { model: ResumeModel };

export function ResumeDocument({ model }: ResumeDocumentProps) {
	const { sections, headings } = model;
	return (
		<Document title={model.name} author={model.name} language={model.locale}>
			<Page size="A4" style={styles.page}>
				<Text style={styles.name}>{model.name}</Text>
				{model.title && <Text style={styles.title}>{model.title}</Text>}
				<View style={styles.contact}>
					{model.location && <Text>{model.location}</Text>}
					{model.email && (
						<Link src={`mailto:${model.email}`} style={styles.link}>
							{model.email}
						</Link>
					)}
					{model.links.map((link) => (
						<Link key={link.url} src={link.url} style={styles.link}>
							{link.label}
						</Link>
					))}
				</View>

				{sections.summary && (
					<Section label={headings.summary}>
						<Text>{sections.summary}</Text>
					</Section>
				)}

				{sections.experience && (
					<Section label={headings.experience}>
						{sections.experience.map((item) => (
							<View key={item.id} style={styles.entry} wrap={false}>
								<View style={styles.row}>
									<Text style={styles.bold}>
										{item.role}
										{item.company ? ` · ${item.company}` : ''}
									</Text>
									<Text style={styles.muted}>
										{item.startLabel} – {item.endLabel}
									</Text>
								</View>
								{item.location && <Text style={styles.muted}>{item.location}</Text>}
								{item.bullets.map((bullet, index) => (
									<View key={index} style={styles.bullet}>
										<Text>•</Text>
										<Text style={{ flex: 1 }}>{bullet}</Text>
									</View>
								))}
							</View>
						))}
					</Section>
				)}

				{sections.education && (
					<Section label={headings.education}>
						{sections.education.map((item) => (
							<View key={item.id} style={styles.entry} wrap={false}>
								<View style={styles.row}>
									<Text style={styles.bold}>
										{item.degree}
										{item.institution ? ` · ${item.institution}` : ''}
									</Text>
									<Text style={styles.muted}>{item.period}</Text>
								</View>
								{item.note && <Text style={styles.muted}>{item.note}</Text>}
							</View>
						))}
					</Section>
				)}

				{sections.skills && (
					<Section label={headings.skills}>
						{sections.skills.map((group) => (
							<View key={group.id} style={styles.entry} wrap={false}>
								{group.title && <Text style={styles.bold}>{group.title}</Text>}
								<Text>{group.skills.join(', ')}</Text>
							</View>
						))}
					</Section>
				)}

				{sections.achievements && (
					<Section label={headings.achievements}>
						{sections.achievements.map((group) => (
							<View key={group.year || 'undated'} style={styles.entry}>
								<View style={{ flexDirection: 'row' }}>
									<Text style={styles.year}>{group.year}</Text>
									<View style={styles.body}>
										{group.items.map((item) => (
											<View key={item.id} style={{ marginBottom: 6 }} wrap={false}>
												<Text style={styles.bold}>{item.title}</Text>
												<Text style={styles.muted}>
													{[item.issuer, item.date].filter(Boolean).join(' · ')}
												</Text>
												{item.description && <Text>{item.description}</Text>}
												{item.link && (
													<Link src={item.link.url} style={styles.link}>
														{item.link.label ?? item.link.url}
													</Link>
												)}
											</View>
										))}
									</View>
								</View>
							</View>
						))}
					</Section>
				)}

				{sections.projects && (
					<Section label={headings.projects}>
						{sections.projects.map((project) => (
							<View key={project.id} style={styles.entry} wrap={false}>
								<View style={styles.row}>
									<Text style={styles.bold}>{project.title}</Text>
									<Text style={styles.muted}>
										{[project.role, project.year].filter(Boolean).join(' · ')}
									</Text>
								</View>
								<Text>{project.summary}</Text>
								{project.stack.length > 0 && (
									<Text style={styles.muted}>{project.stack.join(', ')}</Text>
								)}
								{project.href && (
									<Link src={project.href} style={styles.link}>
										{project.href}
									</Link>
								)}
							</View>
						))}
					</Section>
				)}
			</Page>
		</Document>
	);
}

function Section({ label, children }: { label: string; children: ReactNode }) {
	return (
		<View style={styles.section}>
			<Text style={styles.heading}>{label}</Text>
			<View style={styles.body}>{children}</View>
		</View>
	);
}
