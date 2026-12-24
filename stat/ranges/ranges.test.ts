namespace $ {

	const at = ( second: number )=> new $mol_time_moment({ year: 2026, month: 0, day: 0, hour: 0, minute: 0, second })

	$mol_test({

		'regression: months chart is built from Months series, not from Days'() {

			const month = 60 * 60 * 24 * 31
			const ranges = $giper_baza_stat_ranges.make({})

			ranges.Series( 'Months' ).values( [ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 ].map( n => n * month ) )

			const months_chart = ranges.series().slice( -10 )
			$mol_assert_equal( months_chart, [ 1, 1, 1, 1, 1, 1, 1, 1, 1, 1 ] )

		},

		'instant ticked twice in one second is counted once'() {

			const ranges = $giper_baza_stat_ranges.make({})

			ranges.tick_instant( 200, at( 1 ) )
			ranges.tick_instant( 200, at( 2 ) )
			ranges.tick_instant( 200, at( 2 ) )
			ranges.tick_instant( 200, at( 3 ) )

			$mol_assert_equal( ranges.series().slice( 0, 1 ), [ 200 ] )

		},

		'instant not ticked in some second keeps its value there'() {

			const ranges = $giper_baza_stat_ranges.make({})

			ranges.tick_instant( 200, at( 1 ) )
			ranges.tick_instant( 200, at( 3 ) )
			ranges.tick_instant( 200, at( 4 ) )

			$mol_assert_equal( ranges.series().slice( 0, 2 ), [ 200, 200 ] )

		},

	})
}
